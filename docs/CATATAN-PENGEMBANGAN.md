# Catatan pengembangan

Catatan tiap fase, dipindahkan dari README pada Tahap 3 (2026-12-23). Isinya menggambarkan keadaan saat fase itu selesai, jadi sebagian sudah digantikan. Keadaan sekarang ada di `README.md` dan `docs/AUDIT.md`.

## Gaya realistis tanpa wajah (2026-12-23, permintaan pemilik proyek)

Menggantikan gaya balok mainan. Bagian README di bawah yang menyebut balok, stud, kepala bulat atau `build_minifig.py` adalah catatan sejarah.

- **Menu utama**: satu tombol besar "Mulai di sini", misi dikelompokkan (`MISSION_GROUPS` di `logic/roles.ts`), pengaturan dan bantuan dilipat.
- **Karakter**: `minifig.glb` dan `minifig_crowd.glb` dibuat `tools/blender/build_human.py`: tubuh setinggi 1,68 m berproporsi manusia, siku dan lutut, kain berlipat, tangan berjari. Tanpa wajah: tidak ada mata, hidung, mulut atau alis. Serat kain, rambut dan kulit dari shader (`render/people/fabric.ts`). Busana mengikuti aturan lama (ihram dua kain tanpa penutup kepala; wanita selalu berhijab dan berbusana panjang).
- **Jamaah (tahap 4)**: satu orang paling banyak 5.000 segitiga; kerumunan tiga tingkat detail menurut jarak (`people/crowdLod.ts`) dan orang di luar pandangan tidak digambar. Lansia membungkuk, sebagian bertongkat, dan tidak berlari kecil di antara lampu hijau. Petugas masjid berompi kuning. Kursi roda dari `kursi_roda.glb`. Bagian badan di balik kain diwarnai seperti kainnya, supaya kulit tidak tampak saat duduk atau sujud. Contoh semuanya: `?spawn=0,60&barisan=1`.
- **Bangunan**: `render/stoneStyle.ts` menggambar marmer berurat, panel dinding dan ubin lantai tanpa tekstur; `render/SkyLight.tsx` memberi pantulan langit pada lantai dan emas (mati pada kualitas Rendah).
- **Ka'bah, Hijr Ismail, Maqam Ibrahim, lampu awal tawaf**: `public/assets/buildings/kaaba.glb` dari `tools/blender/build_tahap1.py`, tiga tingkat detail (`render/Kaaba.tsx`). Bidang kaligrafi kosong bertanda "perlu aset kaligrafi". Letak dan tabrakan tidak berubah. Sumber ukuran: `docs/UKURAN.md`; lisensi: `docs/LISENSI-ASET.md`.
- **Mataf dan bangunan Masjidil Haram**: `public/assets/buildings/masjid.glb` dari `tools/blender/build_tahap2.py`: modul tiang, lengkung, pagar, fasad, lentera, menara dan kubah, ditata `render/haram/modules.ts`; tiap benda memilih tingkat detailnya sendiri dan yang di luar pandangan tidak digambar (`render/haram/InstLod.tsx`).
- **Mas'a**: `public/assets/buildings/masaa.glb` dari `tools/blender/build_tahap3.py`: lantai dua arah dengan jalur kursi roda, bukit Safa dan Marwah, lampu hijau, plafon, tiang, dan meja Zamzam; ditata `render/haram/masaaModules.ts`.
- **Masyair**: `public/assets/buildings/masyair.glb` dari `tools/blender/build_tahap5.py`: tenda Mina, jumrah dan jembatannya, Jabal Rahmah, potongan Masjid Namirah dan Masy'aril Haram, pohon mimba, lampu, papan batas, tikar dan kerikil. Denah dari OpenStreetMap (`tools/data_masyair.py` → `data/masyairOsm.ts`); ditata `render/masyair/modules.ts`, digambar `render/masyair/Masyair.tsx`. Hanya lantai dasar jembatan yang bisa dijelajahi, Jabal Rahmah belum bisa didaki, dan Masjid Namirah didekatkan ke Jabal Rahmah.
- **Madinah, bandara, hotel, bus**: `nabawi.glb` (Masjid Nabawi dan Bir Ali) dan `layanan.glb` (bus, mobil, hotel, bandara, kurma, perabot) dari `tools/blender/build_tahap6_nabawi.py` dan `build_tahap6_layanan.py`. Payung halaman membuka dan menutup menurut waktu permainan. Ukuran dan sumber: `docs/UKURAN.md`.
- **Gerbang** (diganti 2026-12-27/28 oleh modul di `fasad_haram.glb`): `render/haram/gateGeo.ts` membuat portal berlengkung lancip dari `GATE_SPECS`, dipakai juga gerbang 38 Masjid Nabawi. Model balok (`gate_*.glb`, `nabawi_gate.glb`, `brick_*.glb`) dihapus.
- **Video pembuka**: `video/` (Remotion) merangkai empat adegan Blender Cycles dari `tools/blender/render_video.py`.
- **Beban gambar**: sekitar 420–690 ribu segitiga dan 190–480 draw call di titik yang diperiksa. **FPS di HP sungguhan belum diukur**; bila berat, pilih kualitas Rendah.
- **Batasan**: grafis di browser tidak sehalus videonya; gerakan shalat masih ilustrasi dan belum ditinjau pembimbing manasik; hiasan dan ukuran gerbang adalah pendekatan, bukan replika resmi.

## Cara kerja hitungan tawaf

- Garis awal sejajar sudut Hajar Aswad (sudut timur Ka'bah).
- Yang dihitung adalah **sudut bersih berlawanan arah jarum jam** mengelilingi pusat Ka'bah.
- Tiap putaran punya 4 checkpoint yang harus dilalui berurutan.
- Mundur mengurangi kemajuan, jadi bolak-balik di garis awal tidak menambah hitungan.
- Hijr Ismail tertutup tabrakan, sehingga lintasan selalu di luarnya.
- Keluar dari pelataran menjeda hitungan tanpa menghapus kemajuan.

## Alur umrah dan hitungan sa'i

Urutan misi: garis Hajar Aswad → tawaf → Maqam Ibrahim → Zamzam → Bukit Safa → sa'i → tahallul. Tiap tahap punya tiang cahaya hijau di tujuan dan panah arah di kartu pembimbing.

- Safa → Marwah dihitung lintasan 1, Marwah → Safa lintasan 2, dan lintasan 7 berakhir di Marwah.
- Hitungan bertambah hanya saat tiba di ujung yang benar **setelah** melewati titik tengah lintasan, jadi bolak-balik di satu ujung tidak dihitung.
- Berjalan di luar dinding Mas'a menjeda hitungan.
- Area lampu hijau ditandai di lantai dan dengan tiang hijau.

Uji otomatis seluruh alur: buka `/?autopilot=1` (umrah lengkap) atau `/?autopilot=sai`. Elemen `#autotest` harus berakhir `laps=7 trips=7 phase=done screen=complete`.

## Sertifikat manasik dan jalan-jalan setelah umrah

Setelah tahallul pada mode **Mulai umrah**, layar selesai menampilkan sertifikat latihan manasik: pemain mengetik nama, lalu mengunduhnya sebagai PNG. Sertifikat hanya terbit bila tawaf 7 putaran dan sa'i 7 lintasan benar-benar lengkap (`logic/certificate.ts`, `earned`); latihan sa'i saja dan mode jelajah tidak mendapatkannya. Sertifikat terakhir tersimpan di localStorage dan bisa dibuka lagi dari menu utama.

Dari layar yang sama pemain bisa langsung jalan-jalan: lanjut dari tempat berdiri di Masjidil Haram tanpa misi, jelajah Makkah (mal dan hotel), atau lanjut ke Madinah.

Batasan: nomor sertifikat dibuat acak di perangkat dan tidak tercatat di server, jadi tidak bisa diverifikasi; nama tidak diperiksa. Sertifikat menyatakan selesai latihan simulasi, bukan bukti ibadah. Gambar digambar di kanvas oleh `ui/Certificate.tsx`.

## Madinah (Fase 4)

Menu "Ziarah Madinah" memulai misi 17 langkah dari lobi hotel: check-in → keluar hotel → menyeberang → halaman berpayung → Bab As-Salam → jalur Raudhah → salam di depan makam → Bab Al-Baqi' → Kubah Hijau → Baqi' → bus ke Quba, Qiblatain, Khandaq, Uhud → kembali ke hotel. "Jelajah Madinah" membuka kota tanpa misi.

- Tata letak di `config/madinah.ts` diambil dari OpenStreetMap: Kubah Hijau, Raudhah, gerbang bernomor, menara, batas halaman, Baqi', dua jalan bernama, dan 27 hotel nyata pada posisinya.
- Mesin misi umum di `logic/mission.ts` (5 uji); isi misi di `data/madinahMission.ts`.
- Gedung kota digabung per bagian 240 m dan hanya dimuat dalam radius 560 m dari pemain.
- Lokasi ziarah adalah kawasan kecil terpisah yang dimuat setelah perjalanan bus.
- Tombol matahari di HUD mengganti waktu (pagi, siang, sore, malam): payung menutup, lampu jalan dan jendela menyala.
- Setelah umrah selesai, tombol "Lanjut ke Madinah" membuka pilihan bus atau kereta cepat.

Uji otomatis: `/?autopilot=nabawi` harus berakhir `screen=complete step=13` dan `/?autopilot=madinah` `screen=complete step=11` (misi dipecah, lihat "Urutan Madinah" di bawah). Untuk melihat satu tempat: `/?spawn=x,z&mode=madinahFree[&zone=quba][&tod=malam]`.

Batasan Madinah:
- Bangunan masjid disederhanakan menjadi dua persegi **tanpa atap** (agar kamera orang ketiga bisa melihat ke dalam); kubah geser, mihrab dan ornamen belum ada.
- Hotel pemain ("Hotel Jamaah") fiktif. Hanya lobi dan satu kamar yang bisa dimasuki; lift berupa perpindahan layar. Ruang makan dan koridor belum ada. Hotel bernama lainnya hanya tampak luar.
- Kendaraan dan pejalan kaki mengikuti rute tetap dan **tidak bertabrakan** dengan pemain; belum ada lampu lalu lintas.
- Lokasi ziarah berupa model sederhana; jarak perjalanan yang ditampilkan adalah perkiraan.
- Tiga jalan tanpa nama terverifikasi diberi nama umum ("Jalan sisi barat" dan seterusnya).
- Ketentuan Raudhah dan pemisahan area pria/wanita disampaikan sebagai teks edukatif, bukan aturan yang dipaksakan permainan.
- Suara lingkungan belum ada.

## Masjid Quba dan Quba Avenue

Masjid Quba berada di peta kota Madinah yang sama, sekitar 3 km di selatan Masjid Nabawi, dihubungkan jalur pedestrian Quba Avenue. Garis jalur, titik masjid, alun-alun Ar-Rihba, halte bus, Sumur Aris dan Jalan Al-Hijrah diambil dari OpenStreetMap (`config/madinah.ts`).

- Menu "Ziarah Masjid Quba" memulai misi 8 langkah: penjelasan pembimbing → bersiap → keluar hotel → menuju Masjid Quba (jalan kaki atau bus) → halaman dalam → simulasi shalat dua rakaat → papan sejarah dan keutamaan.
- Cara ke sana: berjalan sepanjang Quba Avenue, naik bus dari halte (menu bus → Masjid Quba), atau "Langsung ke sana" dari peta di mode Jelajah Madinah.
- Tombol peta (M) membuka Peta Madinah: penanda semua landmark, keterangan, navigasi, dan layar sejarah Masjid Quba dalam bahasa Indonesia, Arab dan Inggris (`data/landmarks.ts`).
- Mini-map kini mengikuti pemain (jendela 760 m).
- Uji otomatis: `/?autopilot=quba` (jalan kaki, sekitar 4 menit) dan `/?autopilot=qubabus` harus berakhir `screen=complete step=8`.

Batasan bagian ini:
- Denah Masjid Quba (ruang shalat di sisi kiblat, halaman dalam, serambi, empat menara, kubah putih) mengikuti bentuk umum bangunan 1986 secara sederhana. **Ukuran, jumlah kubah, letak gerbang, warna karpet, interior, tempat wudhu, parkir dan toko adalah perkiraan**, dan proyek perluasan tidak digambarkan. (Bangunan dan interiornya diganti pada 2026-12-26, lihat "Interior Masjid Quba".)
- Gedung di sepanjang Quba Avenue dibuat prosedural; kios, bangku dan pohon ditempatkan berkala, bukan menurut kondisi nyata. Nama "Jalan depan Masjid Quba" adalah nama umum.
- Jarak dan waktu jalan kaki dihitung dari panjang garis di peta ini, bukan dari sumber resmi.
- Pembimbing mengikuti pemain tanpa tabrakan; NPC lain mengikuti rute tetap tanpa penghindaran tabrakan.
- Simulasi shalat adalah ilustrasi gerakan sederhana (berdiri, rukuk, sujud, duduk) dan dinyatakan bukan pengganti shalat.
- Teks sejarah tiga bahasa dan rujukan haditsnya belum ditinjau ahli.

## Belanja: Abraj Al-Bait Mall, Pullman ZamZam, dan toko di Madinah

Menu "Belanja oleh-oleh sebelum pulang" memulai misi 9 langkah: bersiap di kamar → lift → lobi → mal → eskalator ke lantai 1 → beli kurma, parfum dan sajadah → eskalator turun → makan di food court → kembali ke kamar → masukkan oleh-oleh ke koper. "Jelajah Makkah" kini memakai pemain yang sama, sehingga Anda bisa berjalan dari Masjidil Haram ke selatan dan masuk mal atau lobi hotel lewat pintunya.

- **Ekonomi** (`logic/shop.ts`, 8 uji): saldo Riyal simulasi, batas anggaran, keranjang, kasir, struk, tas belanja, riwayat, banding harga antartoko, tawar-menawar di toko tertentu, koper dengan berat dan tiga contoh skenario bagasi.
- **Katalog dan harga** ada di `data/shop.ts` dan bisa diubah; semuanya data simulasi.
- **Zona Makkah:** pelataran (Masjidil Haram + eksterior Abraj Al-Bait), mal, lobi hotel, kamar. Pintu dan lift memindahkan pemain antarzona; lift kamar memerlukan kartu yang didapat saat check-in.
- **Mal:** atrium dua lantai, eskalator naik dan turun yang membawa pemain, lift kaca, dua toko di lantai 1, food court di lantai dasar.
- **Madinah:** empat etalase di deret hotel selatan Masjid Nabawi dan dua di Masjid Quba memakai dompet dan tas yang sama; koper juga ada di kamar Hotel Jamaah.
- Uji otomatis: `/?autopilot=belanja` harus berakhir `screen=complete step=9 saldo=1313`.

Batasan bagian ini:
- Tata ruang mal, lobi dan kamar adalah **rekonstruksi interpretatif**, bukan denah resmi. (Keterangan podium dan menara di sini sudah digantikan langkah 5: tapak dan tinggi dari peta.)
- Hanya satu atrium, dua toko, satu food court dan satu restoran hotel. Toko tidak dimasuki; belanja dilakukan di konternya lewat layar toko. Toko di Madinah berupa etalase tepi jalan.
- "Tampilan 3D produk" masih berupa kotak berwarna di rak dan di layar toko.
- Makan belum beranimasi: pesanan muncul di meja, lalu tombol "Duduk dan makan" menyelesaikannya.
- Koridor hotel belum ada; lift langsung ke kamar. NPC penjual diam di tempat.
- Skenario bagasi adalah contoh, bukan aturan maskapai tertentu.

## Bandara dan perjalanan ke hotel (Expansion Pack, modul 1)

Dua misi 12 langkah, "Tiba di Jeddah" dan "Tiba di Madinah": lorong kedatangan → antre dan pemeriksaan imigrasi → sabuk bagasi → bea cukai → titik kumpul pembimbing → bus rombongan → check-in hotel → kamar.

- **Aula kedatangan** (`render/transit/Airport.tsx`, ukuran di `config/airport.ts`): satu tata ruang generik dipakai untuk kedua bandara; yang berbeda hanya nama, papan, tujuan bus dan teks. Ini bukan denah terminal yang sebenarnya.
- **Gerbang berurutan:** palang imigrasi baru terbuka setelah paspor diperiksa, dan jalur bea cukai baru terbuka setelah koper diambil.
- **Ambil koper** (`logic/arrival.ts`, `ui/ArrivalUi.tsx`): cocokkan nomor label bagasi dengan satu dari enam koper; beberapa pengecoh hanya berbeda urutan angka. Setelah diambil, koper ikut ditarik karakter sampai diletakkan di kamar.
- **Bus rombongan** (`render/transit/BusRide.tsx`): interior dengan kursi, jamaah, sopir dan pembimbing; pemain duduk, pemandangan bergerak sekitar 12 detik, lalu turun di depan hotel. Jeddah berlanjut ke pelataran Masjidil Haram → lobi Pullman ZamZam → kamar; Madinah ke Hotel Jamaah → kamar. Zona hotel yang dipakai adalah zona yang sudah ada.
- **Simpan otomatis:** zona, langkah misi, status paspor, koper dan nomor label ikut tersimpan.
- **Uji:** `bun test` (7 uji baru: label bagasi dan simulasi misi lintas zona untuk kedua kota), `/?autopilot=jeddah` dan `/?autopilot=medinah` berakhir `screen=complete step=12`. Alat lihat: `?spawn=x,z&mode=tibaJed&zone=jed|bus[&koper=1][&open=bagasi]`.
- **Belum ada:** keberangkatan dan check-in pulang, terminal haji, pesawat, antrean yang bergerak, kemacetan atau pemberhentian di jalan, interior bus yang bisa dijelajahi saat berjalan. Jarak dan waktu tempuh di kartu adalah perkiraan. Teks imigrasi, bea cukai dan catatan miqat ditulis dari pengetahuan umum dan belum ditinjau.

## Masjidil Haram pada skala asli (rekonstruksi dari OpenStreetMap)

Bangunan lama (serambi persegi generik dengan delapan menara seragam) diganti. Denah sekarang diambil dari OpenStreetMap (© kontributor OpenStreetMap, ODbL; diunduh 2026-11-14), titik asal di Ka'bah, 1 unit = 1 meter. Datanya ada di `src/game/config/haram.ts`.

| Komponen | Berkas | Sumber bentuk |
|---|---|---|
| `Kaaba` | `render/Kaaba.tsx` | ukuran 10,2 × 11,7 × 13,1 m; pintu, Hajar Aswad, Rukun Yamani, Mizab, syadzarwan, Hijr Ismail bercelah di kedua ujung (angka literatur umum) |
| `Mataf` | `render/Haram.tsx` | poligon pelataran OSM (bukan lingkaran); tepi terdekat 63 m dari Ka'bah |
| `MasjidilHaramMainBuilding` | `render/haram/Building.tsx` | garis luar bangunan dua lantai (21 m) termasuk perluasan Raja Fahd; serambi Mataf 9,5 m |
| `HaramColumns`, `HaramArches` | sama | tiang serambi tiap ±5,6 m dan kisi 9 m di ruang shalat (instancing, 3 draw call); lengkung berlubang di tepi Mataf |
| `HaramGates` | sama | 8 gerbang bernama dan bernomor di dinding bangunan utama, 2 di Mas'a, 1 papan (Raja Abdullah) |
| `HaramMinarets` | sama | 13 menara pada posisi OSM: 9 setinggi 89 m, 4 setinggi 137,5 m |
| `HaramEnvironment` | sama | perluasan Raja Abdullah sebagai massa tertutup |
| `HaramLighting` | sama | lampu sorot Mataf dan menara pada subuh dan malam |
| `SafaMarwah` (`Masaa`) | `render/Masaa.tsx` | Safa dan Marwah pada titik OSM (373 m), bangunan 30 m, plafon, tiang tepi, jalur kursi roda |

- **Bisa dijelajahi:** dari pelataran luar lewat gerbang, melintasi ruang shalat bertiang di lantai dasar, sampai Mataf dan Mas'a. Atap disembunyikan selama pemain berada di bawahnya supaya kamera tetap melihat ke dalam.
- **Waktu:** subuh, pagi, siang, sore, magrib, malam (di mode berzona; mode umrah lama tetap siang).
- **Penyederhanaan yang disengaja:** Mas'a (miring 6,6° dan selebar 40 m seperti di peta; kerangka lokalnya di `config/world.ts`, `fromMasaa` dan `toMasaa`) hanya satu lantai; semua lantai berada pada satu ketinggian.
- **Belum dibuat:** lantai atas, atap yang bisa dipijak, tangga, eskalator, lift dan ramp di dalam masjid; tata tiang radial yang sebenarnya; kubah dan detail fasad; interior perluasan Raja Abdullah; karpet, rak mushaf, tempat wudhu; jalan, terowongan dan hotel di sekeliling masjid selain Abraj Al-Bait. Model GLB belum dipakai; semuanya geometri prosedural.
- **Perlu divalidasi:** nomor gerbang (mengikuti OSM, sedangkan penomoran resmi pernah berubah), tinggi plafon, ukuran Hijr Ismail, letak dan panjang area lampu hijau, lebar menara Abraj. Kaligrafi kiswah hanya memuat lafaz yang memang dikenal ada pada kiswah (syahadat, "Ya Hayyu Ya Qayyum", "Allah"), tetapi bukan salinan khat tsuluts aslinya.
- **Uji:** `/?autopilot=1` (umrah) tetap `laps=7 trips=7 screen=complete` dengan geometri baru; sa'i sekarang 7 × 373 m. Mode uji otomatis tidak lagi menggambar adegan supaya cepat di mesin tanpa GPU.

## Dunia bergaya balok mainan

Seluruh dunia memakai tampilan susunan balok mainan, sementara bentuk, letak dan ukuran bangunan tetap dari data yang sama (OpenStreetMap dan konfigurasi). Nama dan logo merek mainan tidak dipakai.

- **`render/brickStyle.ts`** dipasang sekali untuk semua `MeshStandardMaterial`: dinding mendapat lapisan balok berselang (tinggi 0,4 m, panjang 1,6 m), lantai mendapat sambungan ubin 1,25 m tanpa tonjolan, bidang bertanda `userData.studs` (atap) mendapat deretan stud, dan kekasaran dibatasi supaya mengilap seperti plastik. Pola dihitung di shader dari posisi dunia: tanpa geometri tambahan, tanpa UV, dan tabrakan tidak berubah.
- **Pengecualian:** `userData.noBrick` (kendaraan, kerumunan, benda kecil), material bertekstur kecuali `userData.brick` (fasad), material transparan, dan karakter.
- **Ka'bah** (`render/Kaaba.tsx`) dibangun ulang sebagai model balok: balok hitam, sabuk emas dan deretan pelat emas, pintu emas berdaun dua, tepi atap, Hajar Aswad, Rukun Yamani, Mizab, Hijr Ismail dengan dua lampu. Kiswah bertulisan diganti pelat emas polos, jadi tidak ada lagi kaligrafi buatan.
- **Menara Jam** (`render/Abraj.tsx`): empat muka jam, menara sudut berkubah, mahkota, permata kaca dan bulan sabit; fasad Abraj dicerahkan.

Batasan: balok digambar oleh shader, bukan disusun dari pustaka komponen Blender (StandardBrick, ArchBrick, dan seterusnya belum dibuat); stud hanya gambar, bukan tonjolan nyata; lengkung, kubah, payung dan menara masih bentuk lama yang diberi pola balok; interior, kendaraan dan perabot hanya mendapat pola, belum dimodelkan ulang; pencahayaan tidak diubah, sehingga sisi yang membelakangi matahari masih gelap; performa di HP belum diukur.

## Karakter jamaah bergaya mainan balok (minifigure) — digantikan, lihat "Gaya realistis tanpa wajah"

Semua karakter manusia memakai satu model bergaya mainan balok: kepala silinder berwajah cetak, badan trapesium, tangan capit, kaki balok. Bangunan dan lingkungan tetap realistis. Nama dan logo merek mainan apa pun tidak dipakai di dalam game; bentuknya dibuat sendiri oleh skrip.

- **Berkas:** `public/assets/characters/minifig.glb` (±0,7 MB, ±13 ribu segitiga), dibuat oleh `tools/blender/build_minifig.py` tanpa aset pihak ketiga.
- **Sendi:** hanya leher, bahu dan pinggul, seperti mainan; tidak ada lutut atau siku. Yang berkain panjang (ihram, gamis, abaya) berjalan dengan langkah berayun (`WalkR`, `JogR`, `CarryBagR`), yang bercelana melangkah bebas (`Walk`, `Jog`, `CarryBag`).
- **Klip:** Idle, Wait, Walk/WalkR, Jog/JogR, CarryBag/CarryBagR, TurnLeft, TurnRight, Talk, Point, Wave, RaiseFlag, Shopping, Sit, StandUp, BoardBus, Ruku, Sujud, Julus.
- **Busana sebagai simpul:** `izar`, `rida` / `rida_idtiba`, `robe_m`, `robe_f`, `hijab`, `vest`, `idcard`, `bag`, `flag`, `hair`, `beard`, `moustache`, `glasses`, `brows`, `lashes`. `render/Character.tsx` (`partsFor`, `tintFor`) memilih simpul dan warna dari `look.ts`.
- **Aturan tampilan:** pria berihram tanpa penutup kepala, dada terbuka di balik rida'; wanita selalu berhijab dan berbusana panjang; Tour Leader berompi dengan kartu identitas, tas dan bendera yang digenggam; Mutawwif bergamis dan berjanggut.
- **Variasi NPC:** kulit kuning klasik atau warna natural, rambut hitam atau beruban, janggut, kumis, kacamata (lansia), warna busana dan hijab, tas, kartu identitas, tinggi dan lebar badan.
- **Kerumunan jauh:** `render/people/Figures.tsx` memakai siluet mainan balok dengan instancing (lima draw call).
- **Warna seragam:** `VEST_COLOR` dan `FLAG_COLOR` di `look.ts`.

Batasan: satu desain wajah (variasinya dari janggut, kumis, kacamata, bulu mata); warna polos tanpa tekstur atau lipatan kain; bendera tanpa tulisan; pose shalat hanya pendekatan dengan sendi mainan dan kain panjang bisa menembus lantai saat sujud atau duduk; klip Shopping, Wave, Turn, StandUp dan BoardBus sudah ada di berkas tetapi belum dipicu permainan; perilaku AI Tour Leader (menghitung anggota, memimpin rombongan) belum dibuat; belum ada NPC yang menarik koper; belum diuji di HP.

Model manusia realistis sebelumnya (Human Base Meshes, `tools/blender/build_characters.py`) tidak lagi dimuat game; skripnya masih ada bila ingin dibangun ulang.

## Batasan versi pertama (sudah tidak berlaku seluruhnya)

- Bangunan adalah **aset sementara** dari bentuk dasar, bukan rekonstruksi 1:1. Ukuran Ka'bah dan letak Hijr, Maqam Ibrahim dan garis awal mengikuti referensi umum dan OpenStreetMap.
- Bentuk pelataran dan serambi disederhanakan menjadi persegi.
- **Jarak sa'i di permainan 373 m** per lintasan, dari titik Safa ke titik Marwah di OpenStreetMap; lebarnya 40 m. Angka 240 m dari versi pertama sudah tidak berlaku. Sumber lain menyebut 375 dan 394 m karena cara mengukurnya berbeda, lihat `docs/UKURAN.md`.
- Shalat di Maqam Ibrahim, minum Zamzam dan tahallul berupa satu tombol dengan penjelasan, tanpa animasi.
- Suara pembimbing memakai suara bawaan browser dan belum diuji dengar.
- Jamaah NPC belum punya tabrakan dan belum menghindari pemain.
- Bacaan di `data/duas.ts` **belum ditinjau pembimbing manasik**.
- Kecepatan jalan dipercepat (3,2 m/detik) supaya tujuh putaran selesai dalam beberapa menit.
- Belum ada NPC pembimbing berwujud karakter, Supabase, PWA, hotel, kendaraan, Madinah, atau lokasi haji. Lihat `docs/ROADMAP.md`.

## Latihan manasik haji (Mina, Arafah, Muzdalifah, Jamarat)

Mode `haji` (menu utama: "Latihan manasik haji") memakai mesin misi yang sama dengan ziarah Madinah. Empat kawasan dimuat tersendiri dan dihubungkan bus rombongan:

- **Mina**: deret tenda putih dan tenda rombongan (8 Dzulhijjah dan hari Tasyriq).
- **Arafah**: tenda rombongan untuk wukuf, Masjid Namirah, Jabal Rahmah.
- **Muzdalifah**: tanah lapang malam hari, kerikil, Masjid Masy'aril Haram.
- **Jamarat**: tiga tugu (Ula, Wustha, Aqabah) dengan bak lonjong dan latar jembatan.

Langkah misi ada di `src/game/data/haji.ts` (15 langkah, diuji di `haji.test.ts`; uji main: `?autopilot=haji`). Waktu berganti mengikuti kawasan.

Batasan: tata letak ilustratif, bukan denah asli; jarak antarkawasan perkiraan; kartu hanya memuat urutan yang umum diajarkan, tanpa lafaz doa atau dalil, dan **perlu ditinjau pembimbing manasik**; melempar jumrah berupa satu tombol, belum ada animasi lemparan; tawaf ifadhah dan sa'i tidak dimainkan di mode ini; belum ada kerumunan di kawasan haji.

## Sistem pemain (Sprint 1 dari "Advanced Player System")

- **Buat Karakter** (`src/game/ui/CreateCharacter.tsx`, dari menu utama): nama, pria/wanita, warna kulit, tinggi dan bentuk badan, warna rambut, pakaian perjalanan pria, busana dan warna hijab wanita, tas selempang, kartu identitas; pratinjau 3D yang bisa diseret 360° dengan pilihan busana perjalanan atau ihram. Pilihan disimpan di perangkat (`avatar` di store) dan dipakai `playerLook`.
- Aturan yang tidak bisa diubah pemain: pria berihram tanpa penutup kepala, wanita selalu berhijab, semua tokoh tanpa wajah.
- **Pengaturan kenyamanan**: kepekaan kamera dan ukuran teks (menu utama dan layar jeda).
- **Tombol baru**: I = tas dan dompet, J = jadwal (urutan misi dengan tanda selesai, di layar jeda). Kamera orang ketiga/pertama (C), zoom, joystick HP sudah ada sebelumnya.
- Belum dibuat dari prompt itu: model rambut berbeda (GLB hanya punya satu), koper sebagai pilihan, mode rombongan dan ikut Tour Leader, kursi roda, kontras tinggi, simpan manual, multipemain.

## Misi "Hari Pertama di Madinah", Tour Leader, dan titik informasi Ka'bah

- **Mode `hari1`** (menu utama, paling atas): bangun di kamar → koridor lantai 5 → lift → lobi → bicara dengan Tour Leader → mengikuti rombongan ke halte → bus ke Masjid Quba → penjelasan mutawwif → bus pulang → hotel. Data di `src/game/data/hari1.ts` (9 langkah; uji main `?autopilot=hari1`).
- **Koridor hotel** (zona `koridor`, `Koridor` di `render/madinah/Sites.tsx`): lift kini berhenti di koridor; pintu kamar 512 menuju kamar. Berlaku untuk semua misi Madinah.
- **Rombongan** (`render/madinah/TourGroup.tsx`, logika murni di `logic/follow.ts` + uji): Tour Leader berjalan di lintasan langkah misi sambil mengangkat bendera, berhenti menunggu bila pemain tertinggal lebih dari 11 m, empat jamaah berbaris di belakangnya. NPC rombongan tanpa tabrakan dan tidak menghindari rintangan.
- **Dialog NPC** (`ui/Talk.tsx`, isi di `TALKS`): teks pembuka dan pilihan pertanyaan untuk Tour Leader dan mutawwif.
- **Titik informasi Ka'bah** (`data/haramInfo.ts` + uji): Hajar Aswad, pintu Ka'bah/Multazam, Rukun Yamani, Hijr Ismail, Maqam Ibrahim, Ka'bah. Tombol "Baca" muncul saat mendekat (tidak selama tawaf dan sa'i). Teks perlu ditinjau pembimbing manasik.

## Interior Masjidil Haram: irisan vertikal dua lantai

- **Lantai atas yang bisa dipijak** (`render/haram/Upper.tsx`): teras di atas serambi Mataf (9,5 m, bentuk C) dengan pelat tabrakan, pagar di seluruh tepi, dan pandangan ke Ka'bah. Atap serambi tidak lagi disembunyikan saat pemain berdiri di atasnya (`playerPos.y`).
- **Dua eskalator dan satu lift** di sisi barat (`RIDES` zona `makkah` di `config/mall.ts`, titik di `data/interior.ts`); tinggi lantai per zona lewat `floorH`. Lift memakai perpindahan langsung antarlantai.
- **Misi `interior`** ("Eksplorasi interior Masjidil Haram", 6 langkah; `?autopilot=interior`): Gerbang Umrah → papan petunjuk → eskalator → balkon → turun → Mataf.
- Eskalator dan lift hanya berfungsi di mode yang memakai pemain Madinah/Makkah bertingkat (`interior`, `makkahFree`, `belanja`); di mode `umrah`, `sai`, dan `free` teras ada tetapi eskalator hanya hiasan.
- Batasan: letak eskalator dan lift adalah penempatan simulasi, bukan lokasi fasilitas asli; lantai atas ruang shalat di balik fasad belum ada; belum ada peta indoor per lantai, tangga, atau NPC di lantai atas.

## Navigasi Masjidil Haram (prototipe V5)

- **Graf navigasi dua lantai** (`data/haramNav.ts`, 32 simpul): Mataf, lorong Gerbang Umrah dan Gerbang Raja Abdulaziz, eskalator dan lift sisi barat, teras lantai atas, Mas'a (Safa, Marwah), pelataran selatan sampai pintu hotel. Pindah lantai hanya lewat ruas eskalator (searah) atau lift.
- **A\*** dan petunjuk langkah berikutnya di `logic/navgraph.ts` (murni, teruji): `findPath`, `nearestNode`, `guide`; pilihan `accessible` (tanpa eskalator) dan ruas `closed` untuk pengalihan rute.
- **Uji geometri** (`haramNav.test.ts`): tiap ruas jalan kaki lantai dasar tidak menabrak tiang, Ka'bah, atau Hijr Ismail; simpul lantai atas berada di teras; semua tujuan terjangkau; rute hotel lewat Gerbang Raja Abdulaziz.
- **Peta** (`ui/HaramNav.tsx`, tombol peta atau M di zona Makkah): denah per lantai, posisi pemain, pencarian tujuan, jenis rute, "Kembali ke hotel", batal. Petunjuk tampil sebagai tiang cahaya ke simpul berikutnya dan teks di HUD dengan sisa jarak.
- Hanya berlaku di mode yang memakai zona `makkah` (Jelajah Makkah, setelah misi interior). Belum ada: garis jalur di lantai dunia 3D, pelacakan Tour Leader di Makkah, toilet/wudhu/Zamzam sebagai tujuan, Gerbang Raja Fahd dan gerbang lain, pengalihan rute otomatis saat permainan (hanya tersedia di logika), pemeriksaan lebar jalur.

## Pengendali pemain Makkah disatukan kemampuannya

`render/Player.tsx` (mode umrah, latihan sa'i, jelajah bebas) sekarang punya kemampuan yang sama dengan pengendali zona `makkah`: eskalator (`RIDES`), lift (tombol interaksi di pintu lift, lewat hitungan `tap`), lantai tersimpan (`savedY`), peta Masjidil Haram (tombol peta atau M) dan navigasi graf (`hnav`). Selama tawaf dan sa'i berjalan, eskalator, lift, titik informasi, dan navigasi dinonaktifkan supaya hitungan putaran dan lintasan tidak terganggu. Kedua berkas pengendali masih terpisah; logika bersama ada di `logic/navgraph.ts`, `config/mall.ts`, dan `data/`.

## Navigasi: garis jalur di lantai, gerbang dan fasilitas tambahan

- `render/NavTrail.tsx`: deretan titik hijau di lantai dari pemain ke simpul rute berikutnya di lantai yang sama (berhenti di eskalator atau lift). Tiang cahaya tujuan dibuat ramping selama navigasi peta aktif.
- Graf (`data/haramNav.ts`) bertambah: Gerbang Raja Fahd, Al-Hudaybiyah, Al-Quds, Al-Fath, Bab Ajyad, Gerbang Ajyad (lorong dari data gerbang; bila ujung lorong masih di bawah serambi, rute menyeberang lewat celah di antara dua tiang serambi, `arcadeGap`), tempat minum Zamzam, dan Maqam Ibrahim. Toilet dan tempat wudhu belum dimasukkan karena belum ada modelnya di permainan.

## Sistem peran (role): Jamaah dan Explorer

- `logic/roles.ts` (+ uji): lima peran (`jamaah`, `explorer`, `tourleader`, `mutawwif`, `manager`); hak akses `canPlay(role, mode)` (tidak ada mode yang dimiliki dua peran); progres per peran `RoleProgress` dengan `mark` dan `summary` (misi selesai untuk Jamaah, tempat dikunjungi untuk Explorer; bukan nilai ibadah).
- `ui/RoleSelect.tsx`: halaman pemilihan peran dengan pratinjau karakter 360°. Tour Leader, Mutawwif, dan Travel Manager tampil sebagai "tahap berikutnya" dan tidak bisa dipilih.
- Menu utama mengikuti peran: Jamaah melihat 10 misi (bertanda ✓ bila selesai) dan sertifikat; Explorer melihat 11 tempat yang bisa langsung dituju (Masjidil Haram, Makkah, Madinah, Quba, Qiblatain, Khandaq, Uhud, Mina, Arafah, Muzdalifah, Jamarat).
- Batasan: peran dan progres disimpan di perangkat (tanpa akun); sesi yang sedang berjalan masih satu slot bersama, tombol "Lanjutkan" hanya muncul bila sesi itu milik peran yang aktif; peran tidak terhubung dengan Kloterin.id.

## Peran Tour Leader

- Peran `tourleader` kini bisa dipilih; misinya mode `tlQuba` ("Memimpin rombongan ke Masjid Quba", 8 langkah di `data/tl.ts`; uji main `?autopilot=tl`): briefing → daftar hadir → jemput jamaah yang tertinggal → pimpin ke halte → boarding → bus ke Quba → pimpin ke halaman → serah ke mutawwif.
- `render/madinah/LedGroup.tsx`: enam jamaah NPC mengikuti jejak langkah pemain (`pushTrail`, `trailPoint`, `stepToward`, `countNear` di `logic/follow.ts`, teruji) dengan kecepatan jalan biasa, jadi tertinggal bila pemain berlari. HUD menampilkan "Rombongan: X dari Y di dekat Anda".
- Langkah `kehalte` dan `kumpul` hanya selesai bila pemain sudah di tujuan DAN seluruh rombongan berada dalam 14 m.
- Pemain pria tampil berseragam travel dengan rompi dan bendera kloterin; pemain wanita memakai busana pilihannya dengan bendera.
- Batasan: briefing dan daftar hadir berupa panel percakapan (belum ada dasbor rombongan, pembuatan jadwal, penentuan titik kumpul, atau pengumuman bebas); nama anggota adalah nama contoh; NPC tanpa tabrakan; baru satu misi.

## Peran Mutawwif

- Peran `mutawwif` bisa dipilih; sesinya mode `mwHaram` ("Mengenal Ka'bah bersama rombongan", 14 langkah di `data/mw.ts`; uji main `?autopilot=mw`): buka sesi → untuk tiap titik (Hajar Aswad, pintu Ka'bah, Maqam Ibrahim, Hijr Ismail, Ka'bah, Rukun Yamani; urut searah tawaf) pimpin rombongan sampai berkumpul lalu sampaikan penjelasan → tutup sesi.
- **Tidak ada materi baru**: kartu penjelasan memakai teks `HARAM_SPOTS` apa adanya, dan `mw.test.ts` gagal bila ada kartu yang menyimpang. Materi itu masih perlu ditinjau pembimbing manasik.
- `LedGroup` kini umum (`names`, `late`, `ctx`); rombongan di Masjidil Haram berbusana ihram/abaya. Jalur antar-titik menyusuri lingkar 25 m dari pusat dan diuji tidak menembus Ka'bah, Hijr Ismail, atau Maqam Ibrahim.
- Belum ada: menentukan titik edukasi sendiri, membimbing simulasi tawaf/sa'i jamaah, umpan balik per jamaah, ziarah sejarah di Madinah.

## Peran Travel Manager (dasbor, data contoh)

- `ui/Manager.tsx`: dasbor lima tab (Paket, Jamaah, Rooming, Bus & petugas, Jadwal) yang dibuka dari menu utama saat peran Travel Manager aktif. Tidak ada mode 3D untuk peran ini.
- `logic/manager.ts` (+ uji): `roomingList` (keluarga yang muat mendapat kamar keluarga; selain itu pria dan wanita dipisah; tidak pernah mencampur lawan jenis bukan sekeluarga), `roomingProblems` (pemeriksa), `busManifest` (keluarga tidak dipisah bila muat; kursi kurang dilaporkan di `left`), `MANAGER_TASKS` (lima tugas sebagai progres peran).
- `data/managerSample.ts`: 36 jamaah contoh bernama fiktif, petugas contoh, jadwal contoh. **Tidak ada koneksi ke Kloterin.id dan tidak ada data sungguhan**; pengaturan tersimpan di perangkat.
- Belum ada: mengubah daftar jamaah, mengatur jadwal sendiri, beberapa paket, monitoring kegiatan langsung, ekspor, dan integrasi API.

## Variasi rambut pria

`tools/blender/build_minifig.py` kini membuat tiga model rambut di `minifig.glb`: `hair` (ikal), `hair_short` (pendek rapi), `hair_medium` (sedang, menutup telinga dan tengkuk); botak = tanpa simpul rambut. Pratinjau saja: `blender --background --factory-startup --python build_minifig.py -- <folder> hair`. Di game: `HairStyle`, `HAIR_STYLES`, `hairNodes` di `render/people/look.ts` (teruji; wanita tidak pernah menampilkan rambut), pilihan "Model rambut" di layar Buat Karakter, dan jamaah NPC dekat mendapat model beragam (lansia lebih sering botak). Kerumunan jauh (`Figures.tsx`) masih memakai satu bentuk topi rambut.

## Variasi hijab

`minifig.glb` kini punya tiga model hijab dengan tudung yang sama dan panjang kain berbeda: `hijab_short` (instan pendek, sebatas bahu), `hijab` (sedang, menutup dada), `hijab_long` (khimar panjang sampai pinggul, menyelubungi lengan). Di game: `HijabStyle`, `HIJAB_STYLES`, `hijabNodes` di `render/people/look.ts` (teruji: wanita selalu memakai tepat satu model, pria tidak pernah), pilihan "Model hijab" di layar Buat Karakter, dan jamaah wanita NPC dekat beragam modelnya. Berkas GLB menjadi ±1,06 MB (±24,8 ribu segitiga) karena tudung digandakan untuk tiap model; simpul yang disembunyikan tidak digambar.

## Kepala bulat

Seluruh karakter kini berkepala bulat (bola polos, jari-jari 0,186 m) alih-alih silinder. Di `tools/blender/build_minifig.py` wajah tercetak dan simpul `brows`, `lashes`, `beard`, `moustache`, `glasses` dihapus dari model; rambut dibuat ulang sebagai tudung bola sepusat kepala (`cap`, `on_head`), dan tudung hijab disesuaikan. Kerumunan jauh (`Figures.tsx`) memakai kepala bola dan rambut setengah bola. Pratinjau: `blender ... -- <folder> head`.

## Ihram pria V3 (mesh kain tersendiri)

Di `tools/blender/build_minifig.py`: alat bantu `ring`, `loft`, `fold`; **izar** berupa tabung kain berlipat (lipatan dalam di keliman, menipis ke pinggang) dengan ketebalan kain, pita keliman, tepi lilitan menyerong berlipat diagonal, lipatan tegak, gulungan kain di pinggang dan selipan; **rida'** dan **rida' idtiba'** punya tudung bahu yang ikut tulang lengan, lipatan diagonal di dada dan punggung, ujung kain menjuntai, dan tepi bawah bergelombang; simpul baru **`sandal`** (sol, tali melintang, tali jepit). Pratinjau: `blender ... -- <folder> ihram` (diam, jalan, duduk, rukuk, sujud). Di game `partsFor` menampilkan `sandal` untuk pria berihram dan bergamis. Belum ada: tekstur tenun, gerak kain sekunder, dan LOD terpisah.

## Tawaf dan sa'i: kaki melangkah, jalan otomatis, lari kecil otomatis, tombol istilam dan doa

- **Kaki melangkah di balik kain**: klip `WalkR`, `JogR`, `CarryBagR` (karakter berkain panjang) kini mengayunkan kaki sungguhan (0,32 dan 0,46 rad; sebelumnya 0,13 dan 0,2 sehingga kaki tampak diam). Keliman izar dan gamis pria dilebarkan supaya kaki tidak terlalu menembus kain.
- **Jalan otomatis** (`store.autoWalk`, tombol di kartu tawaf dan sa'i): tawaf menyusuri lingkaran berlawanan arah jarum jam pada jari-jari pemain (paling dekat 19,5 m dari pusat, di luar Hijr Ismail dan Maqam Ibrahim); sa'i menuju ujung lintasan berikutnya. Menggerakkan joystick atau tombol arah mengambil alih sementara.
- **Lari kecil otomatis** (`store.autoJog`, tersimpan; hanya laki-laki): tiga putaran pertama tawaf (ramal) dan di antara dua lampu hijau saat sa'i, dengan kecepatan 4,6 m/detik. Perempuan selalu berjalan. Aturan ini mengikuti yang umum diajarkan dan perlu ditinjau pembimbing manasik.
- **Tombol Istilam** (tawaf): karakter mengangkat tangan kanan (klip `Wave`, lewat prop `gesture`) dan doa istilam ditampilkan. **Tombol Baca doa**: menampilkan doa sesuai posisi. Bila suara pembimbing menyala, judul dan arti doa dibacakan; teks Arab tidak dibacakan mesin.
- Logika murni di `logic/auto.ts` (teruji: tujuh putaran selesai dengan jalan otomatis). Uji main: `?autopilot=auto`.

## Lemari pakaian di kamar hotel (busana terpisah dari status ihram)

- Titik interaksi "Buka lemari pakaian" di kamar hotel Madinah (`kamar`) dan kamar Tower Zamzam (`zroom`); layar `ui/Wardrobe.tsx` dengan pratinjau 360° dan kategori busana, hijab/rambut, tas & aksesori, serta set tersimpan (maks. 3, `store.presets`).
- `logic/outfit.ts` (teruji): `ritualOf` = status ihram dari tahap manasik; `visualState` = busana yang tampil; `outfitRule`; `savePreset`; `presetToApply`.
- Aturan: berganti busana tidak pernah mengubah status ihram. Pria yang sedang berihram tetap memakai dua lembar kain sampai tahallul (pilihan terkunci). Pria yang belum berihram boleh mengenakan kain ihram sebagai persiapan (`store.prepIhram`, dilepas otomatis saat tahallul); itu bukan niat ihram. Perempuan memakai busana longgar dan hijab pilihannya, tidak harus putih.
- Keterangan fikih di layar lemari perlu ditinjau pembimbing manasik. Uji tampilan: `?open=lemari`, `?prep=1`.

## Hotel Tower Zamzam: check-in, lift, koridor, kamar (Architecture V3, irisan pertama)

- **Sistem hotel umum** (`logic/hotel.ts`, `data/hotels.ts`, uji `logic/hotel.test.ts`): satu logika rooming list, check-in, kartu kamar dan lantai lift untuk hotel Makkah (`zamzam`) dan Madinah (`madinah`). Semua nama tamu, nomor kamar dan lantai adalah data contoh fiktif; tidak ada data jamaah sungguhan.
- **Misi** `zamzam` "Check-in, istirahat dan belanja di Tower Zamzam" (`data/zamzam.ts`, 15 langkah): depan hotel → lobi → check-in → lift → koridor lantai 12 → kamar 1207 → letakkan koper → istirahat → lobi → mal → toko kurma → beli → kembali → simpan di koper. Uji main: `?autopilot=zamzam` (berakhir `step=15`).
- **Zona baru** `zkor` (koridor lantai kamar Tower Zamzam). Rute hotel Makkah sekarang lobi ⇄ lift ⇄ koridor ⇄ pintu kamar ⇄ kamar, sama seperti hotel Madinah.
- **Layar** (`ui/HotelUi.tsx`): hasil check-in (kartu kamar, teman sekamar contoh, rooming list) dan panel lift (pilih lantai; lantai kamar hanya terbuka dengan kartu kamar hotel itu). Penunjuk lantai dan bunyi tiba ada di layar perpindahan lift. Lift masih berupa panel dan perpindahan layar, bukan kabin 3D yang bergerak.
- **Interior** (`render/makkah/ZamzamHotel.tsx`, perabot di `render/hotel/Furniture.tsx`): lobi dengan resepsionis, penitipan koper, titik kumpul rombongan, restoran dengan meja makan, pintu kaca otomatis, jam dinding; kamar dengan tempat tidur sesuai tipe kamar, lemari, meja, televisi, AC, cermin, rak koper, kamar mandi, saklar lampu. Semua rancangan interpretatif, bukan denah hotel sebenarnya. Perabot dirakit dari bentuk dasar di kode, belum aset GLB dari Blender.
- Titik interaksi sekarang memilih yang terdekat dalam jangkauan. Alat uji: `?open=checkin`, `?open=lift&stay=1`.
- Nama merek hotel di teks permainan diganti menjadi "Tower Zamzam".

## Miqat Bir Ali dan status ritual ihram (Architecture V4, irisan pertama)

- **Mesin status ihram** (`logic/ihram.ts`, uji `logic/ihram.test.ts`): `NOT_PREPARED → PREPARING → READY_FOR_IHRAM → IN_IHRAM → UMRAH_IN_PROGRESS → TAHALLUL_COMPLETE`. Terpisah dari busana (`prepIhram`, lemari) dan dari langkah misi. Peristiwa di luar urutan diabaikan. Tersimpan di `store.ihram`.
- `ritualOf(mode, phase, ihram)`: di mode `miqat` dan `zamzam` status ihram mengikuti mesin ini; mode lain tetap mengikuti tahap manasiknya. Umrah dan latihan sa'i mulai `UMRAH_IN_PROGRESS`; tahallul mengubahnya ke `TAHALLUL_COMPLETE`.
- **Misi** `miqat` "Persiapan miqat di Bir Ali" (`data/miqat.ts`, 9 langkah): Tour Leader di lobi Madinah → halte → bus → parkir Bir Ali → papan miqat → area persiapan → briefing mutawwif → langkah niat → kembali ke bus → lanjut. Layar akhir bisa lanjut ke check-in hotel Makkah dengan status ihram tetap (`continueToMakkah`). Uji main: `?autopilot=miqat` (berakhir `step=9 ihram=IN_IHRAM`).
- **Layar panduan miqat** (`ui/Miqat.tsx`): persiapan (kain ihram boleh sejak hotel atau di Bir Ali) dan langkah niat dipisah. Teks niat dan talbiyah diambil dari buku doa (`DUAS.niat`, `DUAS.talbiyah`), tidak ditulis ulang. Audio talbiyah belum ada: menunggu rekaman yang sah dan sudah ditinjau.
- Di misi terpandu, halte Bir Ali tidak membuka menu bus sebelum berihram (kartu pengingat belajar, bukan fatwa).
- **Zona** `birali` (`render/madinah/BirAli.tsx`): rancangan interpretatif, bukan denah masjid sebenarnya. Ruang shalat belum bisa dimasuki. Juga jadi tujuan bus ziarah dan tempat Explorer.
- Penjelasan miqat (kartu dan dialog) ringkas dan BELUM ditinjau pembimbing manasik. Alat uji: `?open=miqat`, `?ihram=<status>`, `?mstep=<n>`.
- Belum ada: perjalanan darat Bir Ali → Makkah, kendaraan 3D yang bisa dinaiki, jalan raya, rest area, misi keberangkatan dari kamar (check-out), audio.

## Kerumunan memakai model karakter utama; atap kubah dan payung Masjid Nabawi (Architecture V6, irisan pertama)

- **Kerumunan** (`render/people/Figures.tsx`): semua jamaah NPC di kerumunan sekarang digambar dari `minifig.glb` yang sama dengan pemain (pose diam, instancing per bagian dan bahan): rambut ikal/pendek/sedang, tiga model hijab, izar dan rida, gamis, badan dan tangan yang sama. Langkah digambarkan dengan goyangan badan. Bentuk balok lama (`SimpleFigures`) hanya dipakai bila model gagal dimuat. `tintFor`/`partsFor` pindah ke `render/people/parts.ts`.
- NPC tidak lagi berambut terang berbentuk tudung (terbaca seperti peci): uban dibuat abu-abu tua, lansia berambut ikal atau sedang, botak jarang (`people/look.ts`).
- Biaya: tiap orang sekitar 9–10 ribu segitiga (sebelumnya beberapa ratus). Kinerja di HP belum diukur.
- **Masjid Nabawi** (`render/madinah/Nabawi.tsx`): deretan kubah kecil keperakan di atap bagian lama, kubah besar keperakan di samping Kubah Hijau, menara tenggara berpuncak hijau (mengikuti foto udara rujukan; jumlah dan letak kubah pendekatan). Payung halaman membuka dan menutup dengan animasi sekitar 7 detik saat waktu berganti; ini skenario simulasi, bukan jadwal payung sebenarnya.

## Masjidil Haram mengikuti rujukan visual model 3D (warna dan ciri bangunan)

Rujukan: gambar render di halaman showcase "Masjid Al-Haram Makkah 3d Model" (CGconnect). Hanya gambarnya yang dilihat sebagai rujukan bentuk dan warna; model 3D-nya tidak diunduh atau dipakai.
- Dinding luar bangunan utama dan perluasan utara: marmer abu-abu kebiruan berurat, lis krem, pita hias, jendela lengkung berkisi (`haramFacadeTexture` di `render/textures.ts`). Fasad yang menghadap Mataf tetap krem-emas.
- Menara: alas marmer abu-abu, batang krem, balkon beratap hijau tembaga.
- Atap: tiga kubah merah bata di sisi barat dan satu di ujung Safa (letak pendekatan; ikut tersembunyi saat pemain di bawah atap).
- Gerbang: pilar marmer abu-abu, ambang krem, pinggiran atas bergerigi, pita lengkung bergaris gelap-terang.
- Belum: serambi lama berkubah kecil di tepi Mataf, lengkung besar bertingkat di belakangnya, bangunan sayap perluasan utara dengan atap kaca biru, tiga lengkung terpisah di tiap gerbang.

## Jalan dengan kaki untuk semua karakter

- Kerumunan (`render/people/Figures.tsx`): kaki dan lengan tiap orang diayun di shader memakai bobot tulang model (`swingMaterial`, atribut per orang `aSwing`, ayunan `STRIDE` 0,42 rad). Goyangan badan ke kiri-kanan dihapus.
- Karakter utama dan NPC ber-rig (`tools/blender/build_minifig.py`): klip `WalkR`/`CarryBagR` ayunan kaki 0,42 (dulu 0,32), `JogR` 0,6; goyangan pinggul ke samping dinolkan di semua klip jalan dan lari. Pada ayunan ini kaki sedikit keluar dari kain izar dan gamis saat melangkah.

## Masjid Nabawi lebih detail (Architecture V7, irisan pertama)

Semua di `render/madinah/NabawiParts.tsx`, dirakit di kode (belum aset GLB dari Blender):
- **Kubah Hijau** (`GreenDome`): geometri putar khusus dengan 16 rusuk, tambur berjendela, pita emas, alas bergerigi dengan menara sudut, mustaka dan bulan sabit.
- **Menara** (`NabawiMinaret`): satu pembangkit berparameter dengan dua ragam (`lama` berpuncak kerucut, `perluasan` tiga balkon dan mahkota bulat), pita batu gelap, balkon berpagar.
- **Payung** (`Umbrellas`): kanopi corong berangka emas, alas dan kepala tiang, lampu tiang yang menyala malam hari; buka-tutup beranimasi untuk semua payung dalam satu perhitungan.
- **Atap** (`NabawiRoof`): atap datar dengan 27 kubah beralas persegi (`render/madinah/domes.ts`); tersembunyi saat pemain di dalam masjid.
- **Gerbang** (`GateDoors`): daun pintu kayu berhias emas yang terbuka ke dalam, bingkai emas.
- **Lantai halaman**: `courtyardTexture` (ubin dua rona, bingkai, motif bintang segi delapan).
- **Tingkat keyakinan rujukan**: `data/nabawiRef.ts` (VERIFIED / APPROXIMATED / INTERPRETATIVE) dengan uji `data/nabawiRef.test.ts`.
- Belum: pustaka balok modular dan Geometry Nodes di Blender, LOD, interior (lengkung antar-tiang, lampu gantung, plafon), modul edukasi Raudhah dan Nusuk, audio per zona, mode inspeksi arsitektur, simpul navigasi Nabawi, pengukuran kinerja.
- **Interior Nabawi** (`NabawiInterior`): lengkung bergaris gelap-terang antar-tiang ke dua arah, lampu gantung di puncak lengkung, alas tiang dengan kisi kuningan. Tanpa plafon (langit terlihat dari dalam). Papan `info-raudhah` memakai teks kartu misi yang sudah ada dan menegaskan kunjungan di permainan bukan izin sungguhan.
- **Prototipe gerbang dari balok sungguhan** (`tools/blender/build_nabawi_gate.py` → `public/assets/buildings/nabawi_gate.glb`, 852 balok, 276 stud, sekitar 48 ribu segitiga, 2,7 MB): tiap balok geometri sendiri dengan sudut berpinggul, disusun berselang seperti pasangan bata; stud hanya di sisi atas yang terbuka. Dipasang di gerbang 38 (Bilal) lewat `BrickGate` + `BrickGateColliders`. Gerbang lain masih dinding berpola balok dari shader. Bentuknya rancangan bergaya balok, bukan salinan gerbang asli. Belum ada LOD dan kompresi untuk berkas ini.

## Pustaka balok dan alat ukur beban gambar (Architecture V8, irisan pertama)

- **Pustaka komponen balok** (`tools/blender/build_brick_library.py`): pembangkit tiang (`column`: umpak, lapis kisi, batang dari balok melengkung berselang, pita hias, kepala tiang; parameter tinggi, jari-jari, lebar umpak, jumlah balok per lapis, jarak pita) dan pembangkit lengkung (`arch`: batu baji berselang gelap-terang di busur elips; parameter bentang, tinggi, tebal, kedalaman, jumlah batu). Hasil: `public/assets/buildings/brick_column.glb` (117 balok, 7.740 segitiga), `brick_arch.glb` (15 batu, 660 segitiga), dan metadata bergaya BIM `src/game/data/bricklib.json` (id, kategori, dimensi, bahan, jumlah balok dan segitiga, LOD, tabrakan, interaksi, tingkat keyakinan). Belum memakai Geometry Nodes; pembangkitnya fungsi Python berparameter.
- **Di permainan**: `InstancedGlb` (satu draw call per bahan) memasang dua belas tiang balok dan lengkung balok di segmen koridor di belakang gerbang 38 (`isProtoColumn`). Di luar segmen itu tiang dan lengkung tetap versi sederhana.
- **Alat ukur** `?stats=1`: draw call dan segitiga per frame di sudut kiri bawah (juga di atribut `<html data-calls data-tris>`).
- **Hasil ukur (2026-11-15, peramban tanpa layar, termasuk lintasan bayangan)**: koridor Nabawi kualitas sedang 247 draw call, 1,91 juta segitiga (2,16 juta saat semua lengkung memakai versi balok); Mataf kualitas sedang 250 draw call, 1,98 juta segitiga; Mataf pada lebar layar HP (kualitas rendah) 248 draw call, 0,90 juta segitiga. Penyumbang terbesar adalah kerumunan yang memakai model karakter utama (sekitar 9 ribu segitiga per orang). FPS di perangkat nyata belum diukur.
- Belum dari V8: dinding, lantai, plafon dan kubah interior dari balok; pintu yang bisa dibuka-tutup; jendela; area wudhu; tangga dan ramp; peningkatan lift dan eskalator; audio per zona; pemuatan interior bertahap; LOD.

## Perjalanan umrah berbab (Architecture V10, irisan pertama)

- **Bab** (`logic/journey.ts`, uji `logic/journey.test.ts`): delapan bab menyambung misi yang ada: `tibaMed` → `hari1` → `madinah` → `miqat` → `keMakkah` → `zamzam` → `interior` → `umrah`. Status bab `LOCKED/AVAILABLE/ACTIVE/COMPLETED`; bab berikutnya terbuka setelah bab sebelumnya selesai. Tersimpan di `store.journey`.
- **Yang terbawa antarbab**: dompet, tas dan koper (`carriesWallet`), serta status ihram (`ihramForChapter`: belum berihram sampai bab miqat, berihram di bus, hotel dan pengenalan Masjidil Haram, lalu umrah berlangsung). Misi yang dimulai dari daftar misi biasa berada di luar perjalanan dan tidak mengubah progres bab.
- **Bab baru** `keMakkah` (`data/keMakkah.ts`): perjalanan bus Bir Ali → Makkah di dalam bus (dipersingkat), menggantikan lompatan langsung. Jalan raya belum berupa dunia yang bisa dijelajahi.
- **Layar** (`ui/Journey.tsx`): daftar bab dari menu utama, dan layar selesai bab dengan tombol ke bab berikutnya.
- **Simpanan berversi**: `SAVE_VERSION` dan `migrateSave` (field baru diisi nilai aman, progres lama tidak dihapus).
- **Uji ujung ke ujung**: `?autopilot=journey` menjalankan kedelapan bab berturut-turut (berakhir `bab=8 laps=7 trips=7 ihram=TAHALLUL_COMPLETE`; butuh `--virtual-time-budget` sekitar 6.000.000). Alat uji `?perjalanan=<n>`.
- Belum dari V10: pengelola wilayah dan pemuatan bertahap, koordinat geografis per wilayah, perencana rute global, kendaraan dan NPC yang tersimpan, jam dunia dan jadwal, audio, registri aset, layar muat kontekstual, simpanan awan. Belum dari V9: seluruh pembangkit kota.
- Fasad bertingkat yang menghadap Mataf (`haramInnerTexture`): lengkung runcing besar berongga gelap dengan pagar, deret jendela kecil, medali hijau; satu bentang 9 m. Mengikuti gambar pratinjau publik model rujukan; model berbayar itu sendiri tidak diunduh atau disalin.

## Lantai 2 bangunan utama Masjidil Haram

- `render/haram/Floor2.tsx` (`HaramFloor2`): pelat lantai yang bisa dipijak di seluruh bangunan utama di luar cincin teras (tabrakan trimesh, 9,5 m), deret lengkung sungguhan di sepanjang `RING_OUTER` (bentang 9 m) yang menggantikan fasad bergambar, tiang kisi 18 m, karpet hijau, pagar balkon di tiga ruas sisi timur, dan dinding penutup ke arah Mas'a.
- Masuk dari teras lewat lengkung: tepi teras yang berimpit dengan deret lengkung tidak lagi berpagar (`render/haram/Upper.tsx`). Teras dicapai dengan eskalator atau lift yang sudah ada.
- `config/haram.ts`: `inMainHall`, `ringRuns`, `ringPiers`, `floor2Columns`, `F2_BAY`; uji `config/haramFloor2.test.ts`.
- `HideWhenInside` punya `insideUpper`: atap dan kubahnya disembunyikan selama pemain berada di ruang lantai 2. Tanpa plafon. Bukaan gerbang diberi tabrakan di ketinggian lantai 2.
- Rancangan permainan (interpretatif): tata ruang, kisi tiang dan warna karpet bukan denah lantai atas yang sebenarnya. Belum ada: simpul navigasi peta untuk lantai 2, lengkung antar-tiang, lantai 3 dan atap yang bisa dipijak, akses tangga dari gerbang.

## Urutan Madinah: Masjid Nabawi dulu, baru ziarah (skema simpanan versi 3)

- **Bab 2 = misi `nabawi`** ("Masjid Nabawi", 13 langkah, `NABAWI_STEPS`): dua belas langkah pertama misi Madinah lama tanpa diubah (check-in → halaman → payung → Bab As-Salam → Raudhah → salam → Bab Al-Baqi' → Kubah Hijau → pintu Baqi'), lalu kembali ke hotel.
- **Bab 3 = misi `madinah`** ("Ziarah Madinah bersama rombongan", 11 langkah, `MADINAH_STEPS`): tujuh langkah pertama misi `hari1` (kamar → lobi → Tour Leader → bus rombongan → Masjid Quba → mutawwif), lalu Qiblatain, Khandaq, Uhud, pulang. Tour Leader dan rombongan (`TourGroup`) tampil juga di misi ini.
- Misi `hari1` tetap ada sebagai misi lepas di menu; langkah jalan kaki sendiri ke Quba tetap ada di misi lepas `quba`.
- **Langkah Baqi' untuk karakter perempuan**: teks langkah dan kartu berbeda (`Step.female`, `stepView`): mendoakan dari luar pagar. Keterangan ini praktik di lapangan menurut pemilik proyek dan belum ditinjau pembimbing manasik.
- **Migrasi** (`migrateOrder` di `logic/journey.ts`, `SAVE_VERSION` 3): id bab `c2` dan `c3` berganti arti, jadi simpanan versi 1–2 diterjemahkan. Quba selesai tetapi Nabawi belum → bab Nabawi belum selesai dan `journey.qubaDone` dipasang, sehingga bab Ziarah mulai dari Qiblatain. Di tengah bab Quba → lanjut di langkah yang sama pada bab Ziarah, sesudahnya bab Nabawi. Di tengah bab lama → dipetakan ke misi dan langkah yang setara. Bab kini terbuka hanya bila semua bab sebelumnya selesai.
- **Uji**: `logic/save.test.ts` dan `state/store.migrate.test.ts` memakai 19 simpanan asli di `logic/fixtures/saves-v1/`; `?autopilot=nabawi`, `?autopilot=madinah`, `?autopilot=journey`.
- **Batasan**: simpanan lama yang berhenti saat berjalan dari Baqi' menuju Quba kini menuju halte untuk ke Qiblatain; penunjuk arahnya garis lurus ke halte (tidak mengikuti jalan). Langkah lama 14–17 tidak tertangkap sebagai simpanan asli dan diuji dengan nomor langkah.

## V12 fase A–D: NPC penting dan rombongan (data dan logika; belum tampil di dunia)

- **Identitas** (`data/npc.ts`): satu rombongan fiktif berisi 10 jamaah (sepuluh nama pertama data contoh Travel Manager), satu Tour Leader, satu mutawwif, satu pengemudi. Tiap NPC punya id tetap, profil mobilitas yang ditetapkan untuk simulasi, dan pendamping bila memakai kursi roda. Daftar anggota misi peran Tour Leader dan Mutawwif berasal dari daftar ini.
- **Kamar dan kursi** (`logic/npc.ts`): kamar bersama dan kursi bus memakai aturan `logic/manager.ts`; `identityProblems` memeriksa konsistensinya.
- **Mesin perilaku** (`logic/npcBehavior.ts`): 19 state; transisi hanya lewat tabel dengan syarat dunia. Status ihram per NPC lewat `npcRitual`, terpisah dari busana.
- **GroupDirector** (`logic/group.ts`): titik kumpul, kehadiran, boarding, manifest, keberangkatan, perpindahan kawasan (bus atau sambungan pintu/lift yang ada), check-in dan kamar. `groupStatus` hanyalah ringkasan.
- **Simpanan versi 4** (`logic/partySave.ts`, field `party` di store): state rombongan tersimpan. `partyForChapter` memberi keadaan rombongan yang koheren di awal tiap bab; memulai dan menyelesaikan bab memakainya.
- **Batasan sekarang** (sebelum fase E): NPC beridentitas belum digambar (sejak fase E sudah, lihat "V12 fase E"), dan state mereka hanya berubah di awal dan akhir bab, belum oleh kejadian di tengah bab. Petugas (Tour Leader, mutawwif) tidak dimodelkan berihram. Jadwal mengikuti bab, bukan jam.

## V11 fase 5–8: subtitle dan suara, tanya pembimbing, latihan tahallul, jurnal

- **Subtitle dan suara** (`logic/subtitle.ts`, `ui/voice.ts`, `ui/Subtitle.tsx`): yang dibacakan suara pembimbing tampil sebagai subtitle di bawah layar, penggal demi penggal. Pengaturan di menu utama dan layar jeda: suara nyala/mati, volume, subtitle tampil/sembunyi, ukuran subtitle (tersimpan sejak skema versi 2). Mesin suara peramban hanya membacakan teks bahasa Indonesia; huruf Arab tidak pernah diberikan ke mesin suara. Bila perangkat tidak punya suara, subtitle tetap berjalan menurut waktu baca.
- **Tanya pembimbing** (`ui/Ask.tsx`, tombol 💬 atau `T`): pilih Mutawwif (materi manasik dari `data/kb.ts`) atau Tour Leader (jadwal, titik kumpul, hotel, bus; dibaca dari langkah misi yang sama dengan HUD). Pertanyaan pilihan mengikuti tahap perjalanan; pertanyaan bebas dicocokkan dengan kata kunci. Tidak ada AI generatif: jawaban selalu teks yang sudah tertulis. Pertanyaan tentang keadaan pribadi, hukum fikih dan dalil dijawab dengan penjelasan keterbatasan. Tiap jawaban manasik diberi tanda "belum ditinjau pembimbing manasik · bukan rujukan resmi" selama topiknya belum ditinjau. Yang dicatat hanya id pertanyaan pilihan; teks yang diketik pemain tidak disimpan. Panel tidak tersedia di latihan haji dan di misi peran Tour Leader/Mutawwif.
- **Latihan tahallul** (`logic/tahallul.ts`, `ui/Tahallul.tsx`): layar satu tombol diganti tiga tahap: pelajari → tiga soal pemahaman → pilih cara (laki-laki: mencukur habis atau memendekkan merata; perempuan: memotong ujung rambut) → lakukan. Status ihram baru menjadi selesai tahallul setelah langkah terakhir. Soal bukan ujian: boleh diulang, tidak ada nilai. Semua penjelasan dan kunci jawaban adalah kalimat topik tahallul di knowledge base; pilihan yang salah sengaja dibuat jelas di luar tahallul supaya soal tidak memutuskan perkara khilafiyah. Yang sudah pernah lulus soalnya boleh langsung ke tahap terakhir.
- **Jurnal perjalanan** (`logic/journal.ts`, `ui/Journal.tsx`): 13 bab cerita dengan statusnya, materi yang sudah dicapai, pertanyaan yang pernah diajukan, dan catatan pribadi (maksimal 4.000 karakter, tersimpan di perangkat). Dibuka dari menu utama, layar jeda, daftar bab, layar akhir bab, atau penanda bab. Tanpa skor.
- **Penanda bab di HUD** (`StoryChip`): selama perjalanan berbab, kartu tujuan menampilkan "Bab n/13 · judul".
- **Alat uji**: `run.sh dom` (cetak DOM), `run.sh click` (tekan tombol menurut teksnya lalu baca simpanan), `BUDGET` untuk `shot`; parameter `?voice=1`, `?tanya=<id>`, `?tanya=bebas&q=<teks>`, `?layar=tahallul`, `?tstage=soal|praktik`, `?jurnal=1|isi`. Baris `#autotest` kini diakhiri `cerita=<jumlah bab cerita selesai>`.
- **Batasan sekarang** (dua yang pertama sudah diselesaikan di fase 9 dan 11, lihat bagian berikutnya): soal pemahaman baru ada untuk topik tahallul. Autopilot masih melewati layar latihan tahallul dengan memanggil langkah akhirnya langsung. Subtitle hanya muncul saat suara pembimbing menyala. Suara sungguhan (terdengar atau tidak, mutu suara bahasa Indonesia di HP) belum diuji di perangkat nyata. Mengetik di kolom pertanyaan dan di catatan jurnal belum diuji dengan ketikan sungguhan. Tampilan lebar HP belum diperiksa (Chrome headless tidak bisa lebih sempit dari sekitar 500 px). Semua materi manasik tetap belum ditinjau.

## V11 fase 9–11: latihan manasik, mutawwif pendamping, uji ujung ke ujung

- **Latihan manasik** (`logic/practice.ts`, `ui/Practice.tsx`, menu utama): sembilan topik knowledge base. Tiap topik: baca materi → soal pemahaman (dua soal, tahallul tiga) → lulus, lalu tombol untuk mempraktikkannya di misi yang sesuai. Kunci dan penjelasan tiap soal menunjuk kalimat topiknya di `data/kb.ts` (bukan diketik ulang); pilihan yang salah sengaja dibuat jelas keliru. Lulus mencatat topik di catatan belajar dan tampil di jurnal. Tanpa nilai, boleh diulang.
- **Mutawwif pendamping** (`logic/companion.ts`, `render/haram/Companion.tsx`): di mode umrah dan latihan sa'i, karakter mutawwif berjalan di sisi kanan-belakang pemain (saat tawaf itu sisi luar). Tanpa tabrakan, tidak memengaruhi hitungan. Di tiap tahap ia menyampaikan satu kalimat knowledge base di HUD dengan tombol "Tanya mutawwif"; kalimat itu ikut dibacakan bila suara menyala.
- **Hijr Ismail**: pendamping tidak pernah berada di dalam Ka'bah atau area Hijr Ismail (termasuk dinding dan celahnya). Setiap posisi melewati `safe`, dan uji memeriksa seluruh jalurnya: tujuh putaran tawaf pada delapan jari-jari, gerak acak dengan perpindahan mendadak, dan semua posisi serta arah pemain di pelataran. Di peramban, baris `#autotest` melaporkan `pendamping=ok` bila ia tidak pernah masuk selama permainan.
- **Autopilot menempuh latihan tahallul** (`autoTahallul`): pelajari → tiap soal dijawab keliru sekali lalu tepat → pilih cara → lakukan. `Game.tsx` tidak lagi memanggil langkah akhir secara langsung. Baris `#autotest` kini diakhiri `pendamping=… tahallul=<tahap>/<jumlah peristiwa>/<jawaban keliru> paham=<topik yang lulus>`; untuk umrah nilainya `tahallul=belajar,soal,praktik,selesai/12/3 paham=tahallul`.
- **Uji ujung ke ujung di tingkat store** (`state/e2e.test.ts`): delapan bab dijalankan lewat aksi store untuk karakter pria dan wanita, sambil bertanya kepada kedua pembimbing, mengerjakan latihan, dan menulis catatan di tiap bab dan tiap fase umrah. Yang dijaga: status ritual dan progres hanya berubah oleh langkah manasik.
- **Alat uji**: `?latihan=1|<topik>`, `&lstage=soal`.
- **Batasan sekarang**: pendamping belum ada di bab "Mengenal Masjidil Haram" (dunia berzona memakai pengendali pemain yang lain) dan belum beridentitas NPC V12. Ia tidak menghindari kerumunan atau tiang, hanya Ka'bah dan Hijr Ismail. Kalimatnya tampil sekali per tahap. Gerak pendamping hanya diperiksa lewat tangkapan layar diam dan angka `#autotest`, belum ditonton. Semua materi manasik dan soal tetap belum ditinjau pembimbing manasik.

## Model crowd ringan (2026-11-16)

- **Masalah**: tiap orang di kerumunan digambar dari model pemain (`minifig.glb`, sekitar 9 ribu segitiga per orang), sehingga kerumunan menjadi beban gambar terbesar.
- **Perubahan**: kerumunan sekarang memakai `public/assets/characters/minifig_crowd.glb`, versi yang disederhanakan dari model yang sama. Simpul, bahan dan tulangnya sama, jadi rambut, hijab, kain ihram, warna per orang dan ayunan kaki-lengan di shader tetap berjalan dengan kode yang sama (`render/people/Figures.tsx`, `CROWD_URL` di `render/people/parts.ts`). Pemain, pembimbing dan NPC ber-rig tetap memakai model penuh. Bila berkas ringan gagal dimuat, kerumunan jatuh ke bentuk balok sederhana seperti sebelumnya.
- **Pembuatnya**: `bun tools/assets/build_crowd_lod.mjs [rasio] [galat]` (bawaan 0,12 dan 0,05; memakai `@gltf-transform` dan `meshoptimizer` sebagai devDependencies). Normal dibuang, titik disatukan menurut letak, disederhanakan, lalu normal dihitung ulang dengan batas sudut 40°; klip animasi dan simpul yang tidak dipakai kerumunan dibuang. Hasil: 30.330 → 3.741 segitiga untuk seluruh bagian, 314 KB (model penuh 1,4 MB). **Jalankan ulang setiap kali `minifig.glb` dibangun ulang.**
- **Per orang**: pria berihram sekitar 1,5 ribu segitiga (badan 480, rambut ikal 277, izar 530, rida' 193); wanita sekitar 1,1 ribu (badan 480, hijab 608, gamis 24). Uji `render/people/crowdModel.test.ts` menjaga anggaran ini (paling banyak 1.800 per orang, rata-rata di bawah 1.500), kesamaan tulang, dan kelengkapan bagian busana.
- **Hasil ukur `?stats=1`** (peramban tanpa layar, `?spawn=0,40&mode=free&stats=1`, termasuk lintasan bayangan pada kualitas sedang):

  | Tempat dan ukuran layar | Sebelum | Sesudah |
  |---|---|---|
  | Mataf, 390×844 (kualitas rendah, 60 orang tawaf + 20 sa'i) | 196 draw call, 931.294 segitiga | 188 draw call, 286.405 segitiga |
  | Mataf, 1280×720 (kualitas sedang, 140 + 47 orang) | 220 draw call, 1.916.512 segitiga | 222 draw call, 416.821 segitiga |

  Jumlah draw call tidak berubah berarti (selisihnya dari letak orang yang acak tiap muat); yang turun adalah segitiga, sekitar 69% di lebar HP dan 78% di desktop.
- **Yang dikorbankan**: dari dekat, orang di kerumunan lebih bersudut daripada pemain (rambut ikal dan hijab paling terlihat). Diperiksa lewat tangkapan layar diam di Mataf; gerak tidak ditonton.
- **Belum**: FPS di HP sungguhan; pengurangan draw call (kerumunan masih satu draw call per bagian dan bahan, dua kali karena Mataf dan Mas'a terpisah); model penuh untuk beberapa orang terdekat; pengukuran di Madinah.

## Sistem karakter: sisa prompt "Advanced Male & Female Character System" (2026-11-16)

Teks prompt disimpan apa adanya di `docs/prompts/sistem-karakter.md`. Keputusan pemilik proyek: kepala tetap bola polos (bukan silinder). Inventori pakaian dan tingkat detail menengah untuk NPC ditunda ke V12.

### Bagian 1: aksesori di badan
- **Simpul baru di `minifig.glb`** (`tools/blender/build_minifig.py`): `backpack` (ransel di punggung, ikut badan), `handbag` (tas tangan kecil), `shopbag` (tas belanja) dan `docs` (paspor dan tiket); tiga yang terakhir digenggam tangan kiri dan ikut ayunan lengan kiri. Bahan baru `pack`, `shop`, `paper`.
- **Pilihan pemain**: ransel dan tas tangan di layar Buat Karakter dan di lemari kamar hotel (kategori aksesori), tersimpan di `avatar.backpack` dan `avatar.handbag`.
- **Barang bawaan**: tas belanja tampil saat ada barang di inventori (menggantikan kotak kuning di samping badan); dokumen perjalanan tampil di bandara sampai pemeriksaan imigrasi selesai. Tangan kiri hanya memegang satu barang: tas belanja, lalu dokumen, lalu tas tangan (`partsFor(..., carry)`, uji di `people/look.test.ts`).
- Kerumunan tidak memakai simpul-simpul ini (dibuang dari `minifig_crowd.glb`).
- Alat uji `?acc=ransel,tas`. Diperiksa lewat pratinjau Blender (ransel, tas tangan, tas belanja, dokumen) dan satu tangkapan layar Buat Karakter; dokumen di bandara belum dilihat di dalam permainan.
- Ransel menembus kain khimar panjang di punggung.

### Bagian 2: animasi perjalanan
- **Klip baru di `minifig.glb`** (sekarang 30 klip): `HoldSuitcase`, `PullSuitcase`, `PullSuitcaseR`, `ExitBus`, `UseLift`, `OpenDoor`, `CheckIn`, `Manifest`, `Brief`.
- **Koper**: koper beroda ditarik miring di belakang tangan kanan dengan gagang sampai ke tangan (sebelumnya kotak di samping badan); berjalan memakai `PullSuitcase`, diam memakai `HoldSuitcase`.
- **Klip tindakan** (`act` di `Character`, diisi `MadinahPlayer`): menekan tombol lift saat panel lift terbuka dan selama pindah lantai, membuka pintu saat masuk/keluar kamar, menyerahkan dokumen saat check-in, `BoardBus` saat memilih tujuan bus dan selama perpindahan, `ExitBus` satu detik setelah bangkit dari kursi bus, `Shopping` saat toko terbuka. Tour Leader: `Manifest` di langkah periksa kehadiran (bendera diturunkan, kertas di tangan kiri) dan `Brief` di langkah briefing.
- Diperiksa: pratinjau Blender untuk lift dan manifest, satu tangkapan layar koper ditarik di Madinah, autopilot `jeddah`, `tl`, `madinah`, `hari1`, `belanja`, `miqat` selesai. Gerak klip tidak ditonton; pratinjau pintu, check-in, turun bus dan briefing dirender tetapi tidak dilihat satu per satu.
- Belum: `TurnLeft`, `TurnRight` dan `StandUp` masih belum dipakai; klip tindakan hanya untuk pemain di dunia Madinah/hotel/bandara (`MadinahPlayer`), belum untuk NPC.

### Bagian 3: busana tambahan
- **Hijab enam model** (sebelumnya tiga): tambahan `hijab_square` (segi empat, ujung segitiga di dada dan punggung), `hijab_travel` (travel ringkas sebatas leher dan bahu), `hijab_waist` (panjang sepinggang, tidak menyelubungi lengan). Pilihan di Buat Karakter dan lemari (`HIJAB_STYLES`).
- **Busana pria**: `kemeja` (kemeja perjalanan) dan `seragam` (seragam rombongan hijau) di `MEN_WEAR`; keduanya kemeja dan celana, dan tidak pernah menggantikan kain ihram saat berihram.
- **Busana wanita**: `perjalanan` (busana perjalanan) di `WOMEN_WEAR`.
- **Tour Leader wanita** (`femaleLeaderLook`): gamis panjang gelap, rompi rombongan berlogo, hijab menurut pilihan pemain, kartu identitas, bendera. Sebelumnya pemain wanita di peran Tour Leader memakai busana pribadinya.
- Kerumunan tetap memakai tiga model hijab lama; tiga model baru tidak ikut ke `minifig_crowd.glb`.
- Diperiksa: pratinjau Blender tiga hijab baru dari depan; uji `people/look.test.ts` (390 uji lulus); autopilot `1`, `tl`, `madinah`, `journey` selesai. Tour Leader wanita di dalam permainan belum terlihat jelas (tertutup rombongan di tangkapan layar); busana baru hanya berbeda warna, tidak dilihat satu per satu.
- **Ukuran berkas**: `minifig.glb` naik dari 1,40 MB menjadi 1,97 MB, terutama karena tiga hijab baru (masing-masing sekitar 5 ribu segitiga). Sudah dikompresi, lihat "Kompresi model karakter" di bawah.
- Masih belum dari prompt ini: pilihan badan lansia untuk pemain, busana dan perlengkapan khusus Explorer dan Travel Manager, inventori pakaian dan tingkat detail menengah NPC (ditunda ke V12), UV dan atlas tekstur, gerak kain sekunder, simpan awan.

### Kompresi model karakter (2026-11-16)
- **Hasil**: `minifig.glb` 1.928 KB → 811 KB (58% lebih kecil). Bila server juga memakai gzip: 546 KB → 409 KB. Setelah ransel di luar kain ditambahkan (lihat di bawah): 1.952 KB → 812 KB.
- **Cara**: `bun tools/assets/compress_minifig.mjs` memakai `EXT_meshopt_compression` tanpa kuantisasi. Titik, normal, bobot tulang dan kunci animasi tetap angka yang sama; hanya urutan titik yang diubah. Skrip membandingkan setiap segitiga, klip dan rangka sebelum dan sesudah, dan tidak menulis berkas kalau ada yang berbeda. Satu hal yang dibulatkan penulis glTF: skala tulang `skirt` 0,99999976 menjadi 1.
- **Di permainan**: `useGLTF` (drei) sudah membawa pembuka meshopt, jadi tidak ada kode yang berubah dan tidak ada unduhan tambahan. Draco tidak dipakai karena pembukanya harus diunduh terpisah.
- **Tekstur**: model ini tidak punya tekstur (semua warna dari bahan), jadi tidak ada yang diringankan di sisi itu.
- **Urutan setelah `build_minifig.py`**: 1) `build_crowd_lod.mjs`, 2) `compress_minifig.mjs`. Skrip kerumunan bisa membaca berkas yang sudah dikompres, tetapi hasilnya sedikit berbeda karena urutan titik berubah.
- **Pilihan yang tidak diambil**: dengan kuantisasi (letak titik 14 bit) berkas menjadi 567 KB (gzip 238 KB), tetapi letak titik bergeser sedikit dan skrip kerumunan harus membaca sumber yang terpisah.
- **Diperiksa**: 391 uji lulus (termasuk uji baru bahwa berkas memakai kompresi dan di bawah 900 KB); autopilot `1` selesai; tangkapan layar tokoh pemain di Mataf sebelum dan sesudah, selisihnya setara dengan selisih dua tangkapan dari berkas yang sama (tokoh bergerak menurut jam). Alat banding gambar: `bun tools/browser-test/diff.mjs a.png b.png [x,y,lebar,tinggi]`.
- **Belum**: berkas GLB lain belum dikompres (`nabawi_gate.glb` 2,8 MB adalah yang terbesar).

### Ransel tidak lagi tertelan kain hijab (2026-11-16)
- **Sebabnya**: kain khimar di punggung berada tepat di tengah badan ransel, sehingga tas tampak separuh tertelan kain. Hal yang sama terjadi, lebih ringan, pada hijab sedang, segi empat, sepinggang dan instan pendek.
- **Perbaikan**: simpul baru `backpack_out` di `minifig.glb` (`tools/blender/build_minifig.py`): ransel yang sama digeser ke belakang sampai seluruh badan tas berada di luar kain, dengan bantalan punggung yang masuk ke balik kain supaya tidak ada celah pada hijab yang lebih tipis. Tali bahunya tetap di bawah kain. `partsFor` memilih `backpack_out` untuk wanita dengan hijab apa pun kecuali travel (hijab travel berakhir di atas tas); pria dan hijab travel tetap memakai `backpack`.
- Tas dan kain ikut tulang yang sama (badan), jadi keduanya tidak saling menembus saat berjalan atau duduk.
- **Diperiksa**: pratinjau Blender baru `-- <folder> ransel` (tiap hijab dari samping dan belakang, khimar saat berjalan dan duduk, pria berihram); tangkapan layar di permainan untuk khimar dan hijab sedang (`?spawn=0,40&mode=free&gender=wanita&hijab=panjang&acc=ransel`); 392 uji lulus, termasuk uji bahwa tepat satu simpul ransel yang tampil untuk tiap model hijab.
- **Belum**: tali ransel tidak terlihat di atas kain khimar (tertutup kain); lengan masih menembus kain khimar saat mengayun, seperti sebelumnya.

### Perbaikan model kerumunan: bobot tulang terbaca acak (2026-11-16)
- **Gejala**: sejak model kerumunan ringan dipasang, sebagian orang di kerumunan punya "duri" dan serpihan di kepala, rambut dan lengan, dan lengan-kakinya tidak terayun dengan benar. Dulu dilaporkan sebagai "tampak lebih bersudut dari dekat"; itu keliru, ini cacat.
- **Sebab**: `minifig_crowd.glb` ditulis dengan atribut berselang-seling dalam satu penyangga, sedangkan `bucketsOf` di `render/people/Figures.tsx` menyalin `.array` atribut bobot tulang, yang pada atribut seperti itu adalah seluruh penyangga. Bobot dan nomor tulang terbaca acak, sehingga titik acak ikut terayun. Geometri berkasnya sendiri tidak rusak.
- **Perbaikan**: (1) `render/people/attr.ts` `floatCopy` membaca atribut per komponen, apa pun cara penyimpanannya; dipakai untuk letak, normal, nomor tulang dan bobot. (2) `build_crowd_lod.mjs` menulis tiap atribut di penyangganya sendiri. (3) Skrip itu tidak lagi menggabungkan bahan yang warnanya sama: sebelumnya `hip`, `armU_L`, `armU_R`, `armLo` dan `leg` ikut bernama `torso`, sehingga lengan atas dan kaki kerumunan diwarnai seperti badan.
- **Ukuran**: Mataf, `?spawn=0,40&mode=free&stats=1`, headless: 390×844 196 draw call / 286.405 segitiga (sebelumnya 188 / 286.405); layar lebar 229 / 416.802 (sebelumnya 222 / 416.821). Draw call naik karena bahan badan kembali terpisah.
- **Diperiksa**: tangkapan layar Mataf 2560×1440 sebelum dan sesudah (duri hilang, lengan dan kaki terayun); 394 uji lulus, termasuk uji `floatCopy` pada atribut berselang-seling dan uji nama bahan badan model kerumunan; autopilot `1`, `sai`, `mw`, `madinah`, `quba` selesai.
- Model kerumunan dibangun dari `minifig.glb` hasil Blender sebelum dikompres (urutan di "Kompresi model karakter").


## Masjidil Haram V2 (master prompt `docs/prompts/masjidil-haram-v2.md`, dikerjakan per fase)
Keputusan pemilik proyek 2026-11-16: kiswah Ka'bah V2 memakai pita emas tanpa tulisan sampai ada rujukan yang divalidasi; balok sungguhan (Blender) hanya untuk Ka'bah dan empat gerbang utama, sisanya tetap prosedural; tujuh waktu sebagai pilihan suasana tanpa jam sampai ada sumber jadwal salat; kerumunan dan petugas digabung dengan V12 fase I.

### Fase A: misi "Menjelajahi Masjidil Haram"
- **Mode baru `jelajah`** (daftar misi Jamaah; uji main `?autopilot=jelajah`): depan hotel → pelataran selatan → Gerbang Raja Abdulaziz → lorong → Mataf → arahan mutawwif → tawaf tujuh putaran → Maqam Ibrahim dan Zamzam → Safa → sa'i tujuh lintasan → tahallul → kembali lewat gerbang yang sama → hotel. Semuanya jalan kaki di satu dunia, tanpa perpindahan layar.
- **Cara kerjanya**: langkah jalan kaki ada di `data/jelajah.ts` dan memakai mesin misi umum (`logic/mission.ts`); rutenya diambil dari graf navigasi (`data/haramNav.ts`). Tawaf, sa'i dan tahallul tetap memakai tahap ibadah dan hitungan yang sudah ada; di misi ini ketiganya langkah `task` yang selesai hanya bila ibadahnya selesai (`ritualStepDone`). Tahap baru `explore` di `Phase` berarti "berjalan kaki mengikuti langkah misi".
- **Checkpoint dan simpan otomatis**: tiap langkah yang selesai langsung masuk simpanan lokal bersama posisi pemain; "Lanjutkan" di menu kembali ke langkah itu.
- **Busana**: kain ihram tampil menurut status ihram, jadi berganti ke busana hotel sendiri setelah tahallul. Sertifikat manasik terbit dengan syarat yang sama seperti mode umrah.
- Dua belas butir alur di prompt dipetakan ke sepuluh langkah (`JELAJAH_FLOW`).
- **Diperiksa**: uji `data/jelajah.test.ts` (urutan, rute di simpul graf, langkah ibadah tidak bisa dilompati, simulasi jalan); 399 uji lulus; autopilot `jelajah` berakhir `laps=7 trips=7 screen=complete step=10` di depan hotel; autopilot `1`, `sai`, `interior` tetap selesai; satu tangkapan layar awal misi.
- **Belum**: belum dimasukkan ke perjalanan berbab; mutawwif pendamping ikut sejak dari hotel (belum menunggu di Mataf); teks kartu belum ditinjau pembimbing manasik.

### Fase B: kamera tidak menembus bangunan
- `render/camClip.ts` (`useCamClip`): tiap frame satu sinar tabrakan fisika dari kepala pemain ke posisi kamera yang diinginkan. Bila mengenai dinding, tiang, Ka'bah, pelat lantai atas atau perabot, kamera berhenti 0,45 m di depannya, paling dekat 1,1 m dari kepala (`logic/camera.ts` `clipDistance`, teruji). Area pemicu dan badan pemain sendiri diabaikan.
- Berlaku di kedua pengendali pemain: dunia umrah (`render/Player.tsx`) dan dunia berzona (`applyMotion` di `render/motion.ts`), jadi juga di hotel, mal, Madinah dan bandara.
- **Diperiksa**: tangkapan layar di samping Ka'bah sebelum dan sesudah (`?spawn=9,0&mode=free&yaw=-90`: sebelumnya kamera masuk ke dalam Ka'bah); tangkapan di pelataran tanpa penghalang tidak berubah; 401 uji lulus; autopilot `1`, `madinah`, `zamzam`, `interior`, `jelajah` selesai.
- **Belum**: kerumunan tidak punya tabrakan, jadi kamera masih bisa menembus jamaah. Saat pemain menempel dinding, kamera sangat dekat ke kepala (belum beralih otomatis ke kamera orang pertama).

### Fase C: tangga, ramp, navigasi lantai 2, akses bertahap
- **Tangga dan ramp yang benar-benar dipijak** (`config/haramStairs.ts`, `render/haram/Inclines.tsx`): pemain berjalan sendiri naik dan turun, tidak dipindahkan seperti di eskalator. Tabrakannya bidang miring rata; anak tangga hanya gambar. Pelat lantai atas dilubangi di tempat keduanya muncul, dengan pagar di tiga sisi lubang.
  - Tangga: teras barat, di selatan eskalator, 17 m mendatar (sekitar 29°).
  - Ramp: ruang shalat barat, dari lajur di sebelah lorong Gerbang Umrah ke dekat teras, 67 m mendatar, kemiringan 1:7 (sekitar 8°). Ini lebih curam daripada ramp kursi roda yang lazim (1:12); ramp 1:12 butuh 114 m dan tidak muat di lajur bebas tiang yang ada.
  - Keduanya penempatan simulasi di lajur bebas tiang, bukan lokasi tangga dan ramp yang sebenarnya.
- **Navigasi lantai 2** (`data/haramNav.ts`): simpul baru untuk kaki dan puncak tangga, ramp, lengkung dari ruang shalat lantai 2 ke teras, dan tujuan "Ruang shalat lantai 2 (barat)". Jenis sambungan baru `stairs` dan `ramp` di `logic/navgraph.ts`. Rute aksesibilitas sekarang "tanpa eskalator dan tangga": lift jalur utama untuk kursi roda, ramp hanya alternatif bila tidak ada rute lewat lift (keputusan pemilik proyek 2026-11-16; `RAMP_ACCESS_PENALTY`). Ramp tetap 1:7 sebagai penempatan simulasi.
- **Akses bertahap per zona** (`data/haramAccess.ts`): dibuka di versi ini: lantai dasar, teras, ruang shalat lantai 2. Belum dibuka: lantai 3, atap, perluasan Raja Abdullah. Ruas navigasi ke zona tertutup dianggap ditutup (`openGraph`); daftar zona tampil di panel peta.
- **Alat uji baru**: `?autopilot=walk&mode=free&spawn=x,z[&y=9.5]&to=x,z;x,z` berjalan dengan kecepatan jalan biasa menyusuri titik-titik itu.
- **Diperiksa**: karakter berjalan naik dan turun tangga serta ramp dengan alat uji di atas (berakhir di lantai yang benar); empat tangkapan layar (tangga dari bawah, lubang teras, ramp dari bawah, ramp di lantai 2); 408 uji lulus, termasuk uji bahwa tapak tangga dan ramp bebas tiang, ruas navigasi tidak menembus badan tangga atau lubang, tinggi bebas di bawah pelat cukup, dan rute tanpa eskalator dan lift tetap ada; autopilot `1`, `sai`, `interior`, `mw`, `jelajah` selesai. Mataf di lebar HP dari titik uji yang sama: 196 draw call / 286.429 segitiga (sebelumnya 196 / 286.405).
- **Belum**: tangga tanpa bordes; ramp belum memenuhi kemiringan kursi roda; belum ada tangga dari gerbang; denah peta belum menggambar tangga dan ramp sebagai bentuk (hanya simpul); NPC belum memakai tangga atau ramp; di mode `umrah` selama tawaf dan sa'i tangga tetap bisa dinaiki (hitungan dijeda di luar pelataran seperti biasa).

### Fase D: Ka'bah V2 dari balok sungguhan
- **Model**: `public/assets/buildings/kaaba.glb`, dibuat `tools/blender/build_kaaba.py`: 1.308 balok, 14.252 segitiga, 372 KB setelah kompresi meshopt tanpa-rugi (758 KB sebelum). Isinya dinding kiswah dari balok hitam berselang-seling, sabuk emas dua baris balok, pelat emas di bawahnya, pintu emas berpanel, syadzarwan dari balok marmer miring, Mizab, Rukun Yamani, Hajar Aswad dalam bingkai perak, tepi atap, dan dinding Hijr Ismail.
- **Tanpa tulisan**: sabuk, pelat dan pintu polos; berkasnya tidak memuat tekstur atau gambar sama sekali (ada ujinya). Keputusan pemilik proyek: tidak ada tulisan sampai ada rujukan yang divalidasi.
- **Ringan**: hanya muka luar balok yang dibuat (muka depan dan empat pinggul, 10 segitiga per balok), bukan balok utuh. Bayangan dijatuhkan satu balok tak terlihat, bukan ribuan muka balok.
- **Dua tingkat detail** (`render/Kaaba.tsx`, `logic/lod.ts`): model balok dipakai selama kamera dalam 110 m dari Ka'bah (seluruh pelataran tawaf); lebih jauh dari itu, atau bila berkas gagal dimuat, Ka'bah prosedural lama yang tampil. Batas keluar 122 m supaya tidak berganti-ganti di batas.
- **Yang tidak berubah**: ukuran, letak, tabrakan, Hijr Ismail tertutup, hitungan tawaf, lantai dan lampu Hijr Ismail. Uji `render/kaabaModel.test.ts` membandingkan kotak pembatas model dengan `KAABA` dan `HIJR`.
- **Beban gambar**, Mataf di lebar HP dari titik uji yang sama (`?spawn=0,40&mode=free&stats=1`, headless): 190 draw call / 299.009 segitiga (sebelumnya 196 / 286.429).
- **Diperiksa**: lima pratinjau Blender (pintu, Hajar Aswad, Hijr Ismail, sabuk, pintu dari dekat); empat tangkapan layar di permainan (dari pelataran, dekat Hajar Aswad, sisi Hijr Ismail, lebar HP); 413 uji lulus; autopilot `1`, `sai`, `mw`, `interior`, `jelajah` selesai. Tampilan dari jauh (model prosedural) tidak diperiksa lewat tangkapan layar, hanya lewat uji logika jarak.
- **Belum**: stud di sisi atas balok; Maqam Ibrahim masih prosedural; pergantian tingkat detail belum diperiksa di HP sungguhan; warna hitam kiswah dan emas belum dicocokkan dengan rujukan.

### Fase E: empat gerbang utama dari balok sungguhan
- **Model**: `public/assets/buildings/gate_<id>.glb` untuk Gerbang Raja Abdulaziz, Raja Fahd, Raja Abdullah dan Bab As-Salam, dibuat `tools/blender/build_haram_gates.py`. Tiap gerbang 655–790 balok, 7,0–8,4 ribu segitiga, 179–212 KB setelah kompresi meshopt tanpa-rugi. Isinya dua pilar marmer abu-abu, ambang krem, lengkung berundak dengan balok gelap-terang berselang, pita gelap-terang di atas bukaan, jendela berundak, pinggiran atas bergerigi.
- **Model simulasi, bukan replika**: letak gerbang dari OpenStreetMap (uji `config/haramGates.test.ts` memastikan tiap gerbang menempel di garis dinding dan menghadap ke luar). Ukuran portal dan hiasannya pendekatan gaya balok mainan; yang membedakan keempat gerbang hanyalah ukuran dan susunan jendela (tiga jendela tinggi, lima jendela kecil, tujuh jendela di portal 44 m, satu jendela). Belum dicocokkan dengan foto rujukan.
- **Tanpa tulisan hiasan**: berkas model tidak memuat tekstur atau gambar (ada ujinya). Satu-satunya tulisan adalah papan nama gerbang yang sebenarnya, yang sudah ada sebelumnya.
- **Gerbang Raja Abdullah**: sebelumnya hanya papan nama melayang; sekarang portal 44 m di dinding perluasan utara dengan pintu tertutup dan papan "Belum dibuka di simulasi ini", karena zona di belakangnya belum dibuka (`data/haramAccess.ts`).
- **Bab As-Salam**: sebelumnya celah setinggi dinding di sisi timur Mas'a; sekarang portal dengan bukaan 10 m. Gerbang An-Nabi di dinding yang sama mendapat portal prosedural yang sama bentuknya. Tiang tepi Mas'a yang tadinya berdiri di tengah bukaan gerbang dihapus. Bab As-Salam menjadi tujuan di peta (`g_salam`) dengan rute dari Mataf lewat Mas'a.
- **Dua tingkat detail dan unduhan saat mendekat** (`render/haram/Gates.tsx`, `config/haramGates.ts`): model balok dipakai selama kamera dalam 140 m dari gerbang (keluar di 155 m); lebih jauh, atau bila berkas gagal dimuat, portal prosedural yang tampil. Berkas tiap gerbang baru diunduh ketika kamera masuk jarak 220 m, jadi pemain hanya mengunduh gerbang yang didatanginya. Warna kedua tingkat detail sama.
- **Tabrakan**: pilar keempat gerbang sekarang padat (sebelumnya bisa ditembus di bagian yang menonjol dari dinding); bukaan gerbang tetap selebar semula. Tujuh gerbang lain tidak berubah selain letak papan namanya yang sedikit turun.
- **Beban gambar**, di depan Gerbang Raja Abdulaziz pada lebar HP (`?spawn=-49,208&mode=free&stats=1&dist=26&pitch=0.02`, headless): 287 draw call / 298.539 segitiga (sebelumnya 311 / 290.695). Di Mataf (`?spawn=0,40`) tidak berubah: 190 / 298.889.
- **Diperiksa**: dua belas pratinjau Blender; tangkapan layar di permainan untuk keempat gerbang dari luar dan Gerbang Raja Abdulaziz dari dalam; 431 uji lulus; autopilot `1`, `sai`, `jelajah`, `interior`, `mw` selesai.
- **Belum**: bentuk tiap gerbang belum dicocokkan dengan rujukan; jamaah (NPC) di sekitar gerbang belum ada dan masuk fase H; Gerbang Raja Abdullah berada di luar bingkai peta dan bukan tujuan navigasi; pergantian tingkat detail dan unduhan saat mendekat belum diperiksa di HP sungguhan; tujuh gerbang lain masih prosedural (sesuai keputusan).

### Fase F: fasilitas interaktif (Zamzam, rak mushaf, rak sandal, papan arah)
- **Data** (`data/haramFacilities.ts`): dua belas fasilitas di lantai dasar: tiga tempat minum Zamzam (yang lama di pelataran timur, dan dua baru di lorong Gerbang Umrah dan Gerbang Raja Abdulaziz), tiga rak sandal (Gerbang Umrah, Raja Abdulaziz, Raja Fahd), tiga rak mushaf yang menempel pada tiang ruang shalat, dan tiga papan arah. **Letak, bentuk dan nomor rak adalah penempatan simulasi**, bukan lokasi fasilitas yang sebenarnya. Semua diletakkan di tepi lorong bebas tiang sebuah gerbang.
- **Tampilan** (`render/haram/Facilities.tsx`): gaya balok mainan, prosedural. Semua balok dalam satu draw call dan semua tabung dalam satu draw call. Sampul mushaf polos tanpa tulisan; yang berteks hanya papan arah, nomor rak, dan papan nama "ZAMZAM".
- **Minum Zamzam**: klip `Drink` dan simpul `cup` (gelas di tangan kanan) baru di `minifig.glb` (31 klip). Tombol "Minum air Zamzam" memainkan klip sekitar 3 detik (batal bila pemain berjalan) dan menampilkan kartu dengan catatan Zamzam dari buku doa. Klip yang sama dimainkan pada langkah Zamzam di alur umrah.
- **Rak sandal**: simpan dan ambil. Rak mencatat nomornya (`shoes` di simpanan); di rak lain kartu menyebut rak yang benar dan menawarkan navigasi ke sana. Selama sandal dititipkan, sandal pada tokoh pria berihram atau bergamis disembunyikan; pada busana lain tidak ada perubahan tampilan.
- **Rak mushaf**: kartu keterangan dan tombol "Buka buku doa".
- **Papan arah** (`data/haramBoard.ts`): tujuan (Mataf, Mas'a, air Zamzam, rak sandal, lift), kata arah dan jarak **dihitung dari graf navigasi permainan**, jadi papan selalu cocok dengan rute di peta. Kartunya punya tombol "Tunjukkan jalan" ke tiap tujuan. Papan lama di lorong Gerbang Umrah sekarang memakai hitungan yang sama.
- **Navigasi**: tiap tempat minum, rak sandal dan rak mushaf menjadi tujuan di peta (kategori Fasilitas). Fasilitas di satu lorong dirangkai berurutan supaya rute antarfasilitas tidak memutar.
- **Mesin zona** (mode bimbingan mutawwif dan jelajah bebas Makkah): fasilitas tampil dan memberi kartu keterangan, tanpa simpan sandal dan tanpa klip minum.
- **Teks**: keterangan ringkas, menyebut dirinya simulasi, dan **belum ditinjau pembimbing manasik**.
- **Beban gambar** pada lebar HP, headless: di depan Gerbang Raja Abdulaziz 292 draw call / 302.665 segitiga (sebelumnya 287 / 298.539); Mataf 192 / 303.009 (sebelumnya 190 / 298.889); di dalam lorong Gerbang Raja Abdulaziz (`?spawn=-35,154&mode=free&stats=1&dist=7&pitch=0.12&yaw=0`) 300 / 257.318.
- **Diperiksa**: tiga pratinjau Blender klip minum; tangkapan layar di permainan untuk rak sandal, papan arah, tempat Zamzam, rak mushaf, kartu tiap jenis, dan pose minum (`?minum=1`, alat uji yang memainkan klip minum terus-menerus); 447 uji lulus (16 baru di `data/haramFacilities.test.ts`: jarak ke tiang, dinding, tangga, ramp, ruas navigasi; logika sandal; isi papan); autopilot `1`, `sai`, `jelajah`, `interior`, `mw` selesai.
- **Belum**: tokoh tidak berputar menghadap fasilitas saat memakainya; kaki tanpa sandal dan klip minum pada tokoh wanita belum dilihat di tangkapan layar; fasilitas di lorong Gerbang Raja Fahd dan Gerbang Umrah belum dilihat satu per satu (letaknya dijaga uji); tidak ada fasilitas di lantai atas dan di Mas'a; misi jelajah belum memakai fasilitas sebagai langkah; eskalator dan lift (bagian 11 master prompt) sudah ada sejak fase interior dan tidak diubah, lift masih dua lantai.

### Fase G: tujuh waktu (suasana, tanpa jam)
- **Tujuh waktu** (`config/timeOfDay.ts`): Subuh, Pagi, Zuhur, Asar, Magrib, Isya, Larut malam. Isya baru; enam lainnya sudah ada di dunia Madinah dengan kunci lama (`siang` tampil sebagai Zuhur, `sore` sebagai Asar, `malam` sebagai Larut malam) supaya simpanan pemain tetap terbaca.
- **Ini pilihan suasana, bukan jadwal shalat**: tidak ada jam, tidak ada azan (sejak 2026-12-29 ada, lihat "Suara adzan pada waktu shalat"), dan waktu tidak berjalan sendiri. Jam baru ditambahkan setelah ada jadwal shalat yang tervalidasi. Uji memastikan nama waktu tidak memuat angka.
- **Masjidil Haram sekarang mengikuti waktu** (sebelumnya selalu siang di mode umrah, sa'i, jelajah, interior, bebas): warna langit dan kabut, arah dan warna matahari, cahaya lingkungan. Dari Magrib sampai Subuh lampu menyala: plafon ruang shalat, lentera lengkung, lampu halaman, tiga lampu sorot Mataf, dan satu lampu yang mengikuti pemain untuk menerangi ruang shalat di sekitarnya. Zuhur memakai angka cahaya yang sama dengan tampilan semula (dijaga uji).
- **Kepadatan jamaah menurut waktu**: Magrib dan Isya 100%, Subuh dan Zuhur 80%, Asar 70%, Pagi 60%, Larut malam 45% dari jumlah menurut kualitas grafis. **Ini perkiraan suasana untuk permainan, bukan data kepadatan.** Berlaku untuk jamaah tawaf dan sa'i. Akibatnya jamaah pada Zuhur sekarang 80% dari sebelumnya.
- **Memilih waktu**: menu Jeda, bagian "Waktu (suasana)". Mode Masjidil Haram selalu mulai pada Zuhur. Di dunia Madinah tombol waktu yang lama sekarang berputar lewat tujuh waktu. Alat uji `?tod=<kunci>` sudah ada sebelumnya.
- **Beban gambar** di Mataf pada lebar HP (`?spawn=0,40&mode=free&stats=1[&tod=…]`, headless): Zuhur 192 draw call / 284.030 segitiga, Isya 191 / 302.997, Larut malam 190 / 249.792. Lampu malam tidak menambah draw call, tetapi menambah empat lampu titik pada perhitungan cahaya; pengaruhnya pada FPS di HP belum diukur.
- **Diperiksa**: tangkapan layar Mataf pada Subuh, Magrib, Isya; ruang shalat pada Isya; pemilih waktu di menu Jeda lewat klik otomatis (pilihan tersimpan); 454 uji lulus (7 baru); autopilot `1`, `sai`, `jelajah`, `interior`, `mw` selesai.
- **Belum**: suara lingkungan dan aktivitas jamaah menurut waktu (shalat berjamaah, duduk) tidak dibuat, aktivitas masuk fase H; tangkapan Pagi, Asar dan Larut malam diambil tetapi tidak saya lihat; pada malam hari tokoh tampak gelap karena cahaya datang dari atas dan lantai di sekitar pemain terlalu terang; langit malam polos tanpa bintang; jam dinding hotel masih menunjukkan jam perkiraan lama (Isya diisi 20), bukan jadwal shalat; kepadatan di dunia Madinah tidak mengikuti waktu.

### Fase H: kerumunan dengan peran, rombongan, pengunjung gerbang, dan petugas (bersama V12 fase I)
- **Data dan logika** (`data/haramCrowd.ts`): kerumunan Masjidil Haram sekarang disusun dari sembilan peran: jamaah tawaf, jamaah lanjut usia (lebih pelan, di lingkar luar), anggota rombongan, Tour Leader, mutawwif, jamaah berdiri berdoa di tepi pelataran menghadap Ka'bah, pengunjung gerbang, petugas keamanan, dan petugas kebersihan.
- **Jumlah orang tidak bertambah**: peran dibagi dari jumlah yang sama (menurut kualitas grafis dan waktu), jadi beban gambar tetap. Contoh pada 48 orang (kualitas rendah, Zuhur): 38 mengelilingi Ka'bah (32 jamaah, 4 di antaranya lanjut usia, dan satu rombongan berenam), 5 pengunjung gerbang, 2 berdiri berdoa, 2 petugas keamanan, 1 petugas kebersihan. Lebih dari 60% selalu bertawaf (dijaga uji).
- **Posisi adalah fungsi murni dari waktu** (`crowdPose`), tanpa angka acak saat berjalan. Karena itu seluruh jalur bisa diuji, bukan contohnya saja.
- **Uji wajib Hijr Ismail** (`data/haramCrowd.test.ts`): untuk tiap jumlah kerumunan yang bisa muncul (tiga kualitas × tujuh waktu), tiap orang, dan 1.500 titik waktu (lebih dari sejuta posisi), tidak ada yang berada di dalam Ka'bah atau Hijr Ismail termasuk dindingnya, dengan jarak aman 1 m. Jari-jari tawaf terdekat kerumunan 17 m; titik terjauh Hijr Ismail 15,8 m dari pusat. Arah tawaf semua orang berlawanan arah jarum jam dengan Ka'bah di sebelah kiri (diuji).
- **Rombongan**: Tour Leader (kualitas sedang ke atas ditambah satu rombongan mutawwif) berjalan di depan, lima anggota dua baris di belakangnya dengan kecepatan yang sama.
- **Pengunjung gerbang**: berjalan bolak-balik antara luar gerbang dan tepi Mataf lewat lorong Gerbang Raja Abdulaziz, Gerbang Umrah, dan Gerbang Raja Fahd, mengikuti rute peta, di sisi kanan arah jalannya. Diuji bebas dari tiang dan fasilitas.
- **Petugas**: keamanan berdiri di sisi dalam ketiga gerbang itu dan di tepi pelataran; kebersihan berjalan di busur tepi pelataran. **Warna seragam (hijau zaitun dan hijau) adalah pendekatan saya**, bukan seragam yang dicocokkan dengan rujukan; petugas tidak membawa alat.
- **Tidak menghalangi pemain**: kerumunan tidak punya tabrakan fisik, jadi pemain tidak pernah terkunci. Orang yang berjalan menyingkir bila pemain berada dalam 1,3 m; orang tawaf tidak pernah terdorong ke dalam jari-jari aman (diuji).
- **Tingkat detail animasi**: orang yang lebih dari 45 m dari kamera diperbarui tiap 2 frame, lebih dari 90 m tiap 4 frame, tanpa ayunan langkah.
- **Beban gambar** di Mataf pada lebar HP, Zuhur, headless: 193 draw call / 281.886 segitiga (sebelumnya 192 / 284.030).
- **Diperiksa**: tangkapan layar gerbang (dua petugas keamanan di sisi dalam Gerbang Raja Abdulaziz) dan Mataf pada Magrib; 468 uji lulus (14 baru); autopilot `1`, `sai`, `jelajah`, `interior`, `mw` selesai.
- **Belum**: jamaah berkursi roda dalam kerumunan tawaf (yang ada tetap dua di Mas'a); kerumunan sa'i tidak diubah dan jalurnya masih memakai angka acak, jadi belum punya uji jalur; orang tidak saling menghindar satu sama lain (hanya menghindari pemain); tidak ada pose duduk atau shalat pada kerumunan (model kerumunan hanya punya pose berdiri dan ayunan langkah); pengunjung di Bab As-Salam dan Gerbang Raja Abdullah tidak ada; rombongan, pengunjung dan petugas tidak terlihat satu per satu di tangkapan layar selain petugas keamanan; petugas tidak bisa diajak bicara; kerumunan tawaf tidak tampil di mode bimbingan mutawwif dan jelajah bebas Makkah (seperti sebelumnya); gerak di HP sungguhan belum dilihat.

### Kerumunan sa'i dari waktu (lanjutan fase H, melengkapi V12 fase I)
- **Data dan logika** (`data/saiCrowd.ts`): posisi tiap jamaah sa'i sekarang fungsi murni dari waktu (`saiPose`), seperti kerumunan tawaf; tidak ada lagi angka acak saat berjalan.
- **Bolak-balik Safa–Marwah**: tiap orang menempuh Safa → Marwah di lajur timur, menyeberang di titik balik Marwah, kembali di lajur barat, lalu menyeberang di titik balik Safa. Sebelumnya orang yang sampai di ujung langsung berpindah lajur tanpa berjalan menyeberang.
- **Lajur dua arah terpisah** sesuai tata letak Mas'a di permainan: timur menuju Marwah, barat kembali ke Safa, jalur kursi roda di tengah.
- **Lari kecil**: laki-laki berlari kecil (1,8 × kecepatan jalannya, langkah lebih cepat) tepat di antara dua lampu hijau, pada kedua arah; perempuan tetap berjalan biasa. Letak lampu hijau di permainan adalah perkiraan (`config/world.ts`).
- **Kursi roda**: dua jamaah berkursi roda tetap di lajur tengahnya masing-masing (`WHEEL_LANES`, `wheelPose`), sekarang juga dihitung dari waktu. Pejalan kaki tidak masuk jalur tengah selama kursi roda bisa berada di sana; mereka hanya menyeberang di titik balik, di luar jangkauan kursi roda.
- **Uji** (`data/saiCrowd.test.ts`, 7 uji, untuk tiap jumlah jamaah sa'i yang bisa muncul dan satu putaran penuh tiap orang): selalu di dalam Mas'a; urutan Safa → Marwah → Safa tanpa lompatan; lajur tidak pernah tertukar; lari kecil hanya pria dan hanya di area lampu hijau; jalur kursi roda bersih; kursi roda tetap di lajurnya.
- **Juga**: jamaah sa'i menyingkir dari pemain dan memakai tingkat detail animasi yang sama dengan kerumunan tawaf.
- **Diperiksa**: satu tangkapan layar Mas'a (lajur timur dan barat berlawanan arah, jalur tengah kosong); 475 uji lulus; autopilot `sai` selesai.
- **Belum**: lari kecil tidak punya klip sendiri di model kerumunan (yang berubah kecepatan, irama langkah dan pantulan); orang yang menyeberang di titik balik tidak saling menghindar; gerak lari kecil belum dilihat bergerak, hanya lewat uji.

### Fase I: uji regresi, pengukuran, preview (2026-11-17)
- **Uji regresi**: 18 autopilot dijalankan pada build yang sama dan semuanya selesai (`screen=complete`): `1` (umrah, 7 putaran dan 7 lintasan), `sai`, `jelajah`, `interior`, `mw`, `tl`, `miqat`, `zamzam`, `hari1`, `haji`, `madinah`, `nabawi`, `quba`, `qubabus`, `belanja`, `jeddah`, `medinah`, `journey` (8 bab, 13 cerita). Autopilot `walk` tidak dijalankan (perlu titik awal dan tujuan). 475 uji unit lulus; `tsc` bersih.
- **Beban gambar** pada lebar HP 390×844, kualitas rendah, Zuhur kecuali disebut, headless (`?stats=1`):

  | Titik | Parameter | Draw call | Segitiga |
  |---|---|---|---|
  | Mataf | `?spawn=0,40&mode=free` | 193 | 281.886 |
  | Mataf, Isya | `…&tod=isya` | 192 | 300.497 |
  | Dekat Ka'bah | `?spawn=14,18&mode=free` | 210 | 281.566 |
  | Depan Gerbang Raja Abdulaziz | `?spawn=-49,208&mode=free&dist=26&pitch=0.02` | 293 | 281.542 |
  | Lorong Gerbang Raja Abdulaziz | `?spawn=-35,154&mode=free&dist=7&pitch=0.12&yaw=0` | 301 | 236.195 |
  | Mas'a | `?spawn=112,20&mode=free` | 152 | 223.900 |

  Sebelum Haram V2 (setelah model kerumunan ringan), Mataf 196 draw call / 286.405 segitiga. Jadi fase A sampai H tidak menambah beban di Mataf.
- **Yang tidak diukur**: FPS. Angka di atas adalah jumlah gambar per frame di Chrome headless, bukan kelancaran di HP. Target performa belum bisa dinyatakan tercapai sebelum diuji di perangkat sungguhan.

## Masjidil Haram Interior V3 (master prompt `docs/prompts/masjidil-haram-v3.md`, dikerjakan per fase)

### Fase A: lift sungguhan
- `logic/haramLift.ts`: mesin keadaan murni (tertutup → membuka → terbuka → menutup → bergerak). Pintu tidak menutup selama ada orang di ambang pintu; kabin tidak bergerak sebelum pintu rapat; kabin kosong menutup sendiri setelah 5 detik. 8 uji di `haramLift.test.ts`.
- `render/haram/Lift.tsx`: poros berongga (dinding di tiga sisi), dua daun pintu geser di tiap lantai, kabin dengan lantai, plafon berlampu, pegangan dan panel tombol, papan indikator di atas tiap pintu. Pintu baru bisa dilewati setelah terbuka lebih dari separuh.
- Cara pakai: di depan pintu tekan "Panggil lift" (E), masuk ke kabin, pilih "Lantai dasar" atau "Lantai atas" di panel (atau E untuk lantai lain). Pemain terbawa naik atau turun 4,5 detik tanpa layar muat, lalu berjalan keluar.
- Kabin mulai di lantai tempat pemain mulai, supaya simpanan yang berakhir di dalam kabin tidak terkurung.
- Alat uji: `?lift=a[,b]` (panggil ke lantai a; tekan lantai b begitu berada di kabin), dipakai bersama `?autopilot=x&spawn=…&to=…`.
- Diuji di Chrome headless: naik berakhir di lantai atas (y=9,5), turun berakhir di lantai dasar, pintu tertutup menahan pemain di luar; autopilot `interior`, `jelajah` dan `1` tetap selesai. 483 uji lulus.
- Belum: NPC memakai lift (fase D); kamera di dalam kabin sangat dekat ke pemain; hanya satu lift; letaknya penempatan simulasi.

### Fase B: tempat istirahat, wudhu, toilet, penanda akses kursi roda
- `data/haramFacilities.ts`: tiga jenis fasilitas baru. `rest`: bangku di lorong Gerbang Umrah dan Gerbang Raja Abdulaziz; tombol "Duduk beristirahat" memindahkan pemain ke bangku dan memainkan klip `Sit` sampai pemain berjalan lagi (bangku tanpa tabrakan). `wudhu` dan `toilet`: di pelataran selatan, di tepi jalur dari Gerbang Raja Abdulaziz ke hotel; hanya kartu keterangan, tanpa peragaan wudhu.
- Semua fasilitas baru menjadi tujuan di peta (kategori Fasilitas) dan dirangkai ke graf navigasi; ruas pelataran `plaza`–`plaza_w` kini memakai `PLAZA_PATH`.
- Peta: lift di lantai dasar dan lantai atas bertanda ♿ dan berwarna biru (`NavPlace.access`). Ramp 1:7 tidak ditandai karena terlalu curam untuk kursi roda.
- Uji: tempat wudhu dan toilet harus di luar bangunan utama; bangku dikecualikan dari aturan "tidak berdiri di tapak benda". 485 uji lulus.
- Alat uji: `?duduk=1` langsung duduk di bangku terdekat.
- Dilihat di Chrome headless: bangku, tempat wudhu dan tombol interaksinya tampil. Belum: pose duduk belum terlihat jelas di tangkapan layar (sudut kamera), papan toilet belum dilihat, peta bertanda ♿ belum ditangkap layar; letak wudhu dan toilet penempatan simulasi dan teksnya belum ditinjau pembimbing manasik.

### Fase C: zona shalat
- `config/haramPrayer.ts`: tiga zona (selatan di samping lorong Gerbang Raja Abdulaziz, barat di samping lorong Gerbang Umrah, perluasan Raja Fahd). Tiap zona juring cincin berpusat di Ka'bah, jadi semua garis saf melengkung menghadap Ka'bah. 14 saf berjarak 1,4 m: saf 1–8 pria, dua saf kosong sebagai jalan, saf 11–14 wanita. Letak, luas dan pembagian saf adalah penempatan simulasi; di lokasi, area shalat diatur petugas.
- `data/haramPrayer.ts`: tempat berdiri yang lolos aturan jarak (7,5 m dari garis tengah lorong, 3 m dari ruas peta, 1,2 m dari tiang, 2 m dari fasilitas, di luar tangga, ramp dan lift), dan siklus gerakan sebagai fungsi murni dari waktu: dua rakaat (berdiri, ruku', i'tidal, sujud, duduk, sujud), duduk tasyahud, duduk sejenak; 61,5 detik per putaran, tiap orang punya selisih waktu dan tempo sendiri; satu dari empat hanya duduk.
- Jamaah zona shalat adalah peran baru `shalat` di `data/haramCrowd.ts`, diambil dari jamaah tawaf sehingga jumlah orang tidak bertambah. Bagiannya menurut waktu (`TimeInfo.pray`): Magrib dan Isya 12%, Subuh dan Zuhur 10%, Asar 8%, Larut malam 5%, Pagi 4%; paling sedikit tiga orang. Ini perkiraan suasana, bukan jadwal.
- Gerakan digambar tanpa menambah draw call: `render/people/Figures.tsx` mendapat atribut per orang `aPose` (badan membungkuk, kaki terlipat, lengan) yang dihitung di shader dari bobot tulang; normal ikut diputar. Karakter balok tidak punya lutut dan siku, jadi sujud dan duduk adalah pendekatan. Bentuk cadangan (bila model gagal dimuat) tetap berdiri.
- `render/haram/PrayerZones.tsx`: karpet dan garis saf, dua draw call untuk semua zona, tanpa tabrakan. Papan "Area shalat" adalah fasilitas jenis `pray` dengan kartu keterangan dan menjadi tujuan peta kategori Ibadah.
- Batasan yang disengaja: hanya NPC yang shalat, pemain tidak; tidak ada azan, imam, shalat berjamaah atau jadwal. Kartu menyatakan bahwa simulasi tidak menggantikan ibadah nyata dan bukan tuntunan tata cara shalat. Teks dan urutan gerakan belum ditinjau pembimbing manasik.
- Uji: `haramPrayer.test.ts` (17 uji: letak zona, saf menghadap Ka'bah, tempat bebas tiang dan lorong, saf pria dan wanita, siklus dan kemulusan gerakan); uji wajib Hijr Ismail kini mencakup tiap pasangan jumlah × bagian zona shalat. 502 uji lulus.
- Alat uji: `?shalat=ruku|sujud|duduk|qiyam` membekukan semua jamaah zona shalat pada satu gerakan, dipakai bersama `?spawn=-3,114&tod=isya`.
- Dilihat di Chrome headless: karpet, garis saf, jamaah berdiri, ruku', sujud dan duduk tampil; autopilot `1`, `interior` dan `jelajah` tetap selesai. Belum: pose hanya dilihat dari belakang dan dari jauh; papan "Area shalat" dan kartunya belum ditangkap layar; peralihan gerakan belum dilihat bergerak (waktu beku di tangkapan layar); pemain bisa berjalan menembus jamaah yang shalat (kerumunan tanpa tabrakan); belum ada zona shalat di lantai atas.

### Fase D: jamaah di lantai atas, eskalator, lift, dan uji seluruh jalur
- `data/haramUpper.ts`: perjalanan antarlantai sebagai fungsi murni dari waktu (`buildTrip`, `tripPose`). Tiga peran baru di `data/haramCrowd.ts`, diambil dari jamaah tawaf sehingga jumlah orang tetap: `eskalator` (lajur lantai dasar → eskalator naik → balkon, berhenti memandang Ka'bah → eskalator turun; berdiri diam selama di eskalator, lamanya sama dengan eskalator pemain), `lantai2` (berjalan bolak-balik di teras barat atau ke ruang shalat lantai 2), `balkon` (berdiri di pagar menghadap Ka'bah). Titik jalur memakai simpul graf navigasi.
- Kursi roda (`render/people/Wheelchair.tsx`: `HaramWheelchair`): satu jamaah berkursi roda dengan pendorongnya, dari lajur lantai dasar ke lift, naik, ke balkon, lalu kembali lewat lift. Tidak pernah memakai eskalator, tangga atau ramp 1:7. Hadir bila kerumunan 40 orang atau lebih; dua orang ini di luar hitungan kerumunan (seperti kursi roda di Mas'a).
- Lift untuk NPC adalah simulasi sederhana: menunggu 4 detik di depan pintu, tidak digambar 9 detik, lalu muncul di depan pintu lantai tujuan. Kabin yang sebenarnya ikut dipanggil dan diberangkatkan, kecuali bila pemain berada di kabin, di ambang pintu, atau dalam 6 m dari pintu lift.
- Orang di lantai atas ikut disembunyikan selama pemain berada di lantai dasar di bawah atap (lantai atas memang disembunyikan di sana supaya kamera tidak terhalang).
- `data/haramObstacles.ts`: benda padat sebagai data murni (`blockedAt`): dinding luar dengan bukaan gerbang, tiang, fasilitas, poros lift, badan eskalator, tangga dan ramp di lantai dasar; pelat lantai, lubang, bukaan eskalator, pagar, kaki lengkung dan tiang di lantai atas; di antara dua lantai hanya sah di permukaan eskalator.
- Uji (`haramUpper.test.ts`, 7 uji): **seluruh jalur semua NPC pada semua susunan (jumlah × waktu) diperiksa terhadap benda padat, lebih dari 500 ribu posisi, tanpa pelanggaran**; kursi roda diperiksa tiap 0,1 detik. Uji lama "sebagian besar tetap bertawaf" diturunkan dari 60% ke 50% karena peran bertambah; uji menyingkir dari pemain kini hanya menuntut jarak penuh bila orang tawaf tidak tertahan di jari-jari aman (sebelumnya lulus karena kebetulan susunan).
- Dilihat di Chrome headless: jamaah berdiri di pagar balkon menghadap Ka'bah dan penumpang di eskalator tampil. Autopilot `1`, `sai`, `interior`, `jelajah` dan `mw` tetap selesai. Lift pemain tidak berhasil diuji ulang: uji `?autopilot=x&spawn=-84.5,22.5&to=-90,22.5&lift=0,1` berakhir di ambang pintu kabin (y=0), dan hasilnya sama persis pada commit sebelum fase D, jadi bukan akibat fase ini; parameter uji fase A yang berhasil tidak tercatat. Belum: kursi roda dan orang yang berjalan di lantai 2 belum tertangkap layar; NPC tidak terlihat di dalam kabin lift; pintu lift bisa terbuka tanpa orang terlihat masuk; belum ada zona shalat di lantai atas; NPC lantai atas tetap tanpa tabrakan.

### Penghalang lembut di saf yang sedang shalat (permintaan pemilik proyek 2026-11-17)
- `logic/prayBarrier.ts`: tiap jamaah di saf punya daerah 1,6 m × 2,4 m (0,7 m di belakang tumit sampai 1,7 m di depan, melewati tempat sujud). Pemain yang masuk didorong pelan keluar lewat sisi terdekat: gerak ke dalam dibuang, dorongan keluar paling cepat 3,2 m/detik. Dua jamaah yang berjarak kurang dari 2,1 m dianggap rapat: pemain tidak bisa lewat di antaranya dan tidak didorong ke arah tetangga, jadi ia memutar lewat belakang saf atau ujung saf. Berlaku juga untuk jamaah yang duduk di saf.
- Saat tertahan, HUD menampilkan kalimat mutawwif (paling sering tiap 20 detik) dan membacakannya bila suara menyala: "Jangan melintas tepat di depan orang yang sedang shalat; lewatlah di belakangnya atau memutar lewat lorong.", dengan label "materi belum ditinjau pembimbing manasik" dan petunjuk memutar. **Kalimat ini poin baru di knowledge base (topik adab di Masjidil Haram) yang ditulis agen, bukan kalimat yang sudah ada; topiknya tetap BELUM_DITINJAU.**
- Hanya di mesin utama Masjidil Haram (render/Player.tsx); di mesin zona (misi mutawwif dan jelajah Makkah) belum.
- Uji (`prayBarrier.test.ts`, 8 uji): arah dorongan, saf rapat tanpa celah, simulasi berjalan lurus ke saf dari depan dan belakang, dan penghalang tidak menyentuh ruas peta mana pun pada semua susunan. 517 uji lulus.
- Uji di Chrome headless (`?autopilot=x&spawn=…&to=…&tod=isya`, baris `#autotest` kini memuat `shalat=<jumlah peringatan>/<jumlah jamaah di saf>`): berjalan lurus di antara dua jamaah berhenti di belakang saf (z=111, tujuan z=104); berjalan ke ujung saf didorong memutar dan sampai tujuan. Belum: spanduk mutawwif belum ditangkap layar; rasa dorongan belum dicoba dengan tangan di HP.

### Fase E: plafon, lampu, kapital tiang, pola ubin (2026-11-17)
Semua hiasan ini prosedural dan di-instance (tanpa GLB baru) dan merupakan **rancangan permainan bergaya balok mainan, bukan salinan interior Masjidil Haram yang sebenarnya**.
- **Pola ubin** (`hallTileTexture` di `render/textures.ts`, `HaramHallFloor` di `render/haram/Decor.tsx`): ubin marmer 1,5 m, pita abu-abu di sepanjang deret tiang, tapak gelap di kaki tiang, bintang segi delapan di tengah petak. Satu pengulangan = satu petak tiang 9 m, jadi pola jatuh tepat di kisi tiang. Dipakai juga di lantai teras. Satu draw call.
- **Plafon berpanel** (`hallCeilingTexture`): balok di sepanjang deret tiang, bingkai bertingkat, panel lampu di tengah petak yang berpendar (lebih terang pada malam hari). Lantai dasar memakai bidang plafon yang sudah ada; lantai 2 mendapat plafon baru tepat di bawah atap. Plafon hanya menghadap ke bawah, jadi tidak menghalangi kamera yang berada di atasnya.
- **Lampu**: lentera gantung di lantai dasar (tiap dua petak tiang, di tengah petak) dan lampu gantung besar bercincin di lantai 2. Letaknya di `data/haramDecor.ts` dan diuji: tidak menembus tiang, dinding, tangga, ramp, eskalator, lift atau lubang lantai. Lampu satu lantai tidak digambar saat pemain di lantai lain. Lampu hanya berpendar; tidak ada sumber cahaya baru.
- **Kapital tiang** (`capitalGeo`): lonceng persegi emas yang melebar ke atas dengan papan atas krem, menggantikan kotak emas; kapital lantai 2 sekarang menyentuh plafon. Tetap satu draw call per lantai.
- Uji: `data/haramDecor.test.ts` (6 uji). 523 uji lulus; autopilot `1`, `interior`, `jelajah` selesai. Tangkapan layar headless siang dan Isya di lantai dasar dan lantai 2 memperlihatkan keempatnya.
- Biaya di layar 1280×720 kualitas bawaan, memandang ke dalam ruang shalat lantai dasar: 439 draw / 383.600 segitiga; lantai 2: 461 / 432.886. Angka lebar HP diukur di fase G.
- Belum: lengkung antartiang di ruang shalat, ragam hias pada batang tiang, lampu yang benar-benar menerangi lantai.

### Fase F: misi eksplorasi interior dilengkapi (2026-11-17)
Misi `interior` yang sudah ada (gerbang → papan arah → eskalator → balkon → turun → Mataf) dilengkapi menurut master prompt V3 bagian 11:
- **Langkah baru "Temui mutawwif"** (`data/interior.ts`): mutawwif berdiri di tepi barat pelataran Mataf, di luar lingkar tawaf terluar. Pemain menekan "Temui mutawwif"; kartunya menutup tutorial navigasi dan menyebut pilihan berikutnya. Penjelasannya ditandai belum ditinjau pembimbing manasik. Misi sekarang tujuh langkah; sepuluh butir alur di prompt dipetakan di `INTERIOR_FLOW`.
- **Pilihan lanjut tawaf atau sa'i** di layar selesai (`INTERIOR_NEXT`): "tawaf" memulai mode umrah dari awal (tawaf lalu sa'i), "latihan sa'i saja" memulai mode sa'i.
- **Tombol "Lewati eksplorasi"** di kartu misi selama misi berjalan (`skipMission` di store): langsung ke layar pilihan yang sama. Eksplorasi yang dilewati **tidak** dicatat selesai di progres; dalam perjalanan berbab, babnya tetap dianggap lewat supaya cerita bisa berlanjut.
- Uji: `data/interior.test.ts` (6 uji: alur, letak mutawwif, simulasi jalan, langkah tidak selesai tanpa ditekan) dan satu uji store untuk tombol lewati. 530 uji lulus. Autopilot `interior` selesai di langkah 7. Di browser headless: menekan "Lewati eksplorasi" lalu tiap pilihan memulai mode `sai` dan `umrah`.
- Belum: mutawwif di misi ini diam dan tidak bisa ditanya; misi masih memakai eskalator (lift, zona shalat dan fasilitas fase A–C tidak menjadi langkah misi); layar selesai setelah melewati belum dilihat di tangkapan layar.

### Fase G: uji regresi, pengukuran, preview (2026-11-17)
- **Uji regresi**: 18 autopilot dijalankan pada build akhir dan semuanya selesai (`screen=complete`): `1`, `sai`, `jelajah`, `interior` (sekarang 7 langkah), `mw`, `tl`, `miqat`, `zamzam`, `hari1`, `haji`, `madinah`, `nabawi`, `quba`, `qubabus`, `belanja`, `jeddah`, `medinah`, `journey`. 530 uji unit lulus; `tsc` bersih.
- **Lift pemain diuji ulang dan bekerja** naik dan turun: `?autopilot=x&spawn=-84.5,22.5&to=-90,22.5;-85,22.5&lift=0,1` berakhir di `y=9.5`, dan `…&spawn=-85,22.5&y=9.5&…&lift=1,0` berakhir di `y=0`. Uji yang gagal di fase D ternyata cacat alat uji: pengemudi uji berhenti tepat di ambang pintu, dan orang di ambang menahan pintu tetap terbuka. Pengemudi uji sekarang masuk sampai lewat ambang (`render/Player.tsx`); perilaku lift untuk pemain tidak diubah.
- **Beban gambar** pada lebar HP 390×844, kualitas rendah, Zuhur kecuali disebut, headless (`?stats=1`); pembanding adalah angka fase I Haram V2:

  | Titik | Parameter | Draw call | Segitiga | V2 fase I |
  |---|---|---|---|---|
  | Mataf | `?spawn=0,40&mode=free` | 219 | 316.214 | 193 / 281.886 |
  | Mataf, Isya | `…&tod=isya` | 218 | 335.879 | 192 / 300.497 |
  | Dekat Ka'bah | `?spawn=14,18&mode=free` | 236 | 315.894 | 210 / 281.566 |
  | Depan Gerbang Raja Abdulaziz | `?spawn=-49,208&mode=free&dist=26&pitch=0.02` | 365 | 308.728 | 293 / 281.542 |
  | Lorong Gerbang Raja Abdulaziz | `?spawn=-35,154&mode=free&dist=7&pitch=0.12&yaw=0` | 348 | 270.006 | 301 / 236.195 |
  | Mas'a | `?spawn=112,20&mode=free` | 176 | 257.294 | 152 / 223.900 |
  | Ruang shalat lantai dasar (baru) | `?spawn=-120,60&mode=free&pitch=0.06&dist=6` | 275 | 259.558 | - |
  | Ruang shalat lantai 2 (baru) | `?spawn=-130,60&y=9.5&mode=free&pitch=0.06&dist=6` | 344 | 313.486 | - |

  **Haram V3 menambah beban**: di Mataf +26 draw call dan +34 ribu segitiga (+12%); di depan gerbang +72 draw call. Dari tambahan segitiga itu kira-kira 14 ribu milik fase E (kapital tiang 8 ribu, lentera 6,5 ribu) setelah bentuknya dipangkas (sebelum dipangkas fase E menambah 34 ribu); sisanya dari fase A–D dan belum dirinci. Benda yang di-instance tidak dipangkas menurut arah pandang, jadi tambahannya sama di semua titik, termasuk Mas'a.
- **Yang tidak diukur**: FPS. Angka di atas jumlah gambar per frame di Chrome headless, bukan kelancaran di HP. Streaming per lantai, baked lighting dan texture atlas belum dikerjakan; perlu tidaknya baru bisa diputuskan setelah uji di HP sungguhan.
- **Preview** (bukan produksi): `https://umrah-hajj-simulator-7t818k1nq-faru-lapps.vercel.app`, berisi Haram V3 fase A–G. Preview dilindungi login Vercel; tautan berbagi untuk HP dibuat terpisah dan kedaluwarsa dalam 23 jam. Produksi `manasik.kloterin.id` tidak disentuh.

## V12 fase E: NPC beridentitas tampil di dunia (2026-11-17)

Rombongan fiktif yang sama (`data/npc.ts`: 10 jamaah, Tour Leader, mutawwif) sekarang digambar di dunia, dengan tampilan yang tetap untuk tiap orang.

- **Tampilan dari identitas** (`render/people/npcLook.ts`): jenis kelamin dan kelompok usia dari profil, sisanya dari `seed` profil. Kain ihram hanya pada jamaah pria yang busananya `ihram`; wanita tetap berbusana longgar berhijab; petugas tidak dimodelkan berihram.
- **Letak di dunia** (`logic/npcWorld.ts`, fungsi murni): yang tampil hanya NPC yang kawasannya sama dengan zona yang sedang dibuka (di dalam bus atau di kamar tidak digambar; di Madinah baru tampil setelah check-in). Berdiri: Tour Leader di titik kumpul menghadap rombongan, mutawwif di sampingnya, jamaah berbaris empat-empat menghadap Tour Leader, jamaah berkursi roda di belakang dengan pendampingnya tepat di belakang kursi. Tiga titik kumpul: lobi hotel Madinah, depan hotel Tower Zamzam, pelataran barat di luar Gerbang Umrah. **Letaknya penempatan simulasi.**
- **Di perjalanan berbab** (`render/people/PartyNpcs.tsx`): rombongan berdiri di lobi Madinah pada bab Masjid Nabawi dan Miqat, di depan hotel pada bab Tiba di Makkah, di pelataran pada bab Mengenal Masjidil Haram. Hanya tampil saat perjalanan berbab sedang dimainkan (misi yang dimulai sendiri dari menu tidak menampilkannya).
- **Misi rombongan** (`render/madinah/TourGroup.tsx`, mode `hari1` dan `madinah`): empat pengikut tanpa nama diganti sepuluh jamaah beridentitas: dua lajur di belakang Tour Leader, kursi roda dan pendorongnya paling belakang. Di titik awal mereka menyebar ke samping supaya tidak bertumpuk. Anggota rombongan di peran Tour Leader dan Mutawwif (`LedGroup`) memakai tampilan identitas yang sama.
- **Keterangan di HUD**: mendekati seorang NPC (3 m) menampilkan sapaan dan kegiatannya, mis. "TL Farhan · menunggu rombongan" (`nearNpc` di store, tidak disimpan).
- **Alat uji**: `?bab=7` memulai bab ke-7 perjalanan (bab sebelumnya ditandai selesai), bisa digabung `?spawn=x,z&zone=`. Baris `#autotest` ditambah `rombongan=<jumlah digambar> npc=<id terdekat> tl=<x,z Tour Leader>`.
- **Uji**: `logic/npcWorld.test.ts` (15 uji: siapa yang tampil per bab, tidak ada yang bertumpuk saat berdiri dan sepanjang empat lintasan misi, jamaah menghadap Tour Leader, pendorong di belakang kursi, semua berdiri di dalam lobi dan di luar perabot, tidak ada yang di dalam dinding/tiang/fasilitas Masjidil Haram) dan `render/people/npcLook.test.ts` (6 uji). 551 uji lulus; `tsc` bersih. Autopilot `hari1`, `madinah`, `tl`, `mw`, `interior`, `miqat`, `zamzam`, `nabawi`, `journey` (8 bab) selesai. Di browser headless: rombongan terlihat di tiga titik kumpul dan di lobi pada awal misi `hari1`; keterangan HUD muncul di dekat Tour Leader.
- **Beban gambar** (Chrome headless, jendela dan kualitas bawaan, jadi tidak sebanding dengan tabel fase G): pelataran barat 530 → 579 draw call, 332 → 363 ribu segitiga; lobi Madinah 552 → 581 draw call, 461 → 476 ribu segitiga.
- **Belum**: rombongan yang sedang BERJALAN belum dilihat di tangkapan layar (hanya uji unit dan autopilot yang selesai); state NPC masih berubah hanya di awal dan akhir bab, jadi rombongan tetap berdiri di titik kumpul walau pemain pergi (misi rombongan ziarah kota sudah digerakkan di fase F; bab lain fase G); rombongan berjalan dengan kecepatan Tour Leader, belum menurut anggota paling pelan; bab umrah (mesin Masjidil Haram utama) dan zona lain (lobi Zamzam, mal, bandara, bus) belum menampilkan rombongan; jamaah berdiri digambar dengan model kerumunan ringan, tanpa animasi diam; NPC belum bisa diajak bicara (fase K); tambahan 30–50 draw call belum dikurangi; FPS di HP sungguhan belum diukur.

## V12 fase F: boarding dan manifest bus rombongan (2026-11-17)

- **Yang berubah bagi pemain** (misi `hari1` dan bab 3 `madinah`): di halte, sepuluh jamaah rombongan naik bus satu per satu (jamaah berkursi roda dan pendampingnya lebih dulu). HUD menampilkan "Boarding Bus 2: n dari 10 jamaah sudah duduk". Menu halte menampilkan **manifest** (nomor kursi, sapaan, sudah duduk atau masih antre) dan tombol tujuan baru aktif setelah semua jamaah duduk. Pemain naik, Tour Leader naik paling akhir, lalu bus berangkat. Di tujuan rombongan turun dan muncul berurutan.
- **Penggerak** (`logic/boarding.ts`, murni, 14 uji): `groupPhase` menerjemahkan langkah misi menjadi kegiatan rombongan (berkumpul, berjalan, boarding, turun); `reconcile` membawa state rombongan ke kegiatan itu hanya lewat perintah GroupDirector, jadi syaratnya tetap berlaku; `nextBoarders`/`seat` mendudukkan jamaah; `departWithPlayer` menolak keberangkatan dan menyebut nama yang belum duduk; `manifestRows`, `boardingNote` untuk tampilan.
- **GroupDirector** (`logic/group.ts`): `GroupState.away` (anggota yang tidak ikut kegiatan; mutawwif menunggu di Masjid Quba, jadi tidak dihitung dalam kehadiran dan manifest), `rosterOf`, `STOPS`, `excursionParty` (keadaan awal misi rombongan; juga awal bab 3). Simpanan menerima field baru itu (tanpa menaikkan versi skema; field opsional).
- **Dunia** (`render/madinah/TourGroup.tsx`): state rombongan disesuaikan tiap frame selama permainan berjalan; jamaah yang sudah duduk tidak digambar; bus rombongan "BUS 2" diparkir di halte Masjid Nabawi (di Quba menutupi balok bus yang sudah ada). Keterangan NPC di HUD ikut berubah ("antre naik bus", "mengikuti Tour Leader", "menunggu rombongan").
- **Tour Leader tidak lagi berhenti bila pemain berjalan lebih dulu** (`leadStep`, `progressOf` di `logic/follow.ts`): ia hanya menunggu pemain yang tertinggal di belakang. Setelah pemain sampai di halte, ia meneruskan sampai ujung lintasan, baru boarding dibuka.
- **Toko state**: `busTo` (naik bus lewat pemeriksaan manifest), `busNote`; misi rombongan memulai `party` dari `excursionParty`, dan di akhir misi rombongan dikembalikan ke keadaan bab berikutnya.
- **Alat uji**: `?langkah=N` (lompat ke langkah misi), `?open=bus`, `?duduk=3.5` (tiga kelompok pertama langsung duduk, kelompok berikutnya setengah jalan ke pintu), `?autopilot=hari1&lambat=1` (autopilot dengan kecepatan rombongan asli). Baris `#autotest` ditambah `duduk= bus= berangkat=`.
- **Diperiksa**: 567 uji unit; autopilot `hari1` (2 keberangkatan dengan manifest lengkap), `madinah` (5), `journey`, `tl`, `quba`, `qubabus`, `miqat`, `nabawi`, `zamzam`, `interior`, `mw` selesai; `hari1&lambat=1` selesai; tangkapan layar halte (jamaah berjalan ke pintu bus, sisanya antre) dan menu manifest (tombol tujuan nonaktif saat 4 dari 10 duduk, aktif saat 10 dari 10).
- **Belum / batasan**: gerak berjalan ke pintu bus dan muncul berurutan saat turun tidak ditonton sebagai gerak (Chrome headless tanpa autopilot hampir tidak memajukan waktu; autopilot tidak menghasilkan gambar), hanya satu bingkai diam; rombongan TURUN di Quba belum dipotret; di Qiblatain, Khandaq dan Uhud rombongan belum digambar, jadi di sana dicatat turun dan naik seketika; pemain masih bisa berjalan kaki 3 km alih-alih naik bus (rombongan lalu dipindahkan ke halte tujuan tanpa perjalanan bus); kursi di dalam bus tidak digambar (perjalanan bus kota tetap layar perpindahan); Tour Leader tetap terlihat berdiri sampai bus berangkat; urutan naik dan letak bus adalah penempatan simulasi; misi miqat dan perjalanan ke Makkah belum memakai boarding (dikerjakan di fase G); FPS di HP belum diukur.



## V12 fase G: misi rombongan Madinah → Bir Ali → Makkah (2026-11-17)

- **Yang berubah bagi pemain** (bab 4 `miqat`, bab 5 `keMakkah`, awal bab 6):
  - Di lobi Madinah rombongan berjalan bersama Tour Leader ke halte, lalu naik Bus 2 satu per satu dengan manifest seperti di fase F.
  - Di Bir Ali rombongan turun di parkir dan mengikuti langkah misi: papan miqat → area persiapan → halaman masjid → kembali ke bus. Setelah langkah persiapan pemain selesai, jamaah pria tampil berkain ihram; setelah langkah niat, semua jamaah tercatat berihram.
  - Mutawwif, yang menunggu di halaman masjid, ikut berjalan ke bus dan masuk manifest (kursi 2). "Naik bus: lanjut ke Makkah" baru bisa dilakukan setelah semua duduk; bila belum, kartu menyebut siapa yang belum duduk.
  - Di dalam bus ke Makkah yang duduk adalah rombongan yang sama (Tour Leader paling depan, mutawwif berdiri di depan). Saat turun di Makkah rombongan berkumpul di depan hotel Tower Zamzam.
  - Rombongan sekarang berjalan 2,2 m/s (anggota paling pelan yang berjalan kaki), bukan 3 m/s. Ini berlaku juga di misi `hari1` dan `madinah`.
- **Logika** (`logic/boarding.ts`): `tripOf`, `tripPhase`, `miqatPhase`, `drawnZone`, `stopAt`, `syncIhram` (tiap NPC lewat mesin ihramnya sendiri), `joinAll`, `busOrder`. `logic/group.ts`: `miqatParty` (juga awal bab 4), titik kumpul Bir Ali di `STOPS`. `logic/npc.ts`: `marchSpeed`. `data/miqat.ts`: `MIQAT_PATHS`, `MIQAT_BUS`, `miqatPlan`.
- **Dunia**: `TourGroup` dipakai juga di misi miqat (zona `city` dan `birali`), menggambar mutawwif dan bus rombongan di parkir Bir Ali; Tour Leader dan mutawwif diam di `BirAli.tsx` hanya tampil di luar misi miqat. `BusRide` menggambar penumpang beridentitas di mode `keMakkah`.
- **Alat uji**: `?langkah=N` di misi rombongan kini memindahkan rombongan ke zona pemain (`placeAt`), supaya langkah di tengah misi bisa dibuka langsung.
- **Diperiksa**: 575 uji unit (8 baru, termasuk lintasan Bir Ali tidak menembus dinding dan melewati gerbang); autopilot `miqat` (2 keberangkatan bermanifest lengkap, juga dengan `&lambat=1`), `journey` (7), `hari1` (2), `madinah` (5), `medinah`, `jeddah`, `zamzam`, `tl`, `quba`, `nabawi` selesai; tangkapan layar halaman masjid Bir Ali (jamaah pria berkain ihram), boarding di parkir Bir Ali (HUD "4 dari 11 sudah duduk"), interior bus ke Makkah, dan manifest di menu halte Bir Ali (Ust. Hamid di kursi 2).
- **Belum / batasan**: gerak berjalan di Bir Ali tidak ditonton (hanya bingkai diam; lihat batasan fase F); mutawwif yang berjalan di belakang Tour Leader dan rombongan yang turun di depan hotel Makkah tidak terlihat di tangkapan layar; jamaah NPC berihram serentak mengikuti langkah pemain, tidak menjalani persiapan satu per satu, dan tidak berganti pakaian di tempat wudhu; daftar dinding untuk uji lintasan disalin dari `BirAli.tsx` (bukan dibaca dari sana); penumpang bus bandara (bab 1) masih tanpa nama; di bab 6 dan 7 rombongan tetap berdiri di titik kumpul (check-in dan rooming NPC dikerjakan di fase H); bab umrah belum menampilkan rombongan; keadaan "sudah check-out dari hotel Madinah" tidak dimodelkan; FPS di HP belum diukur.


## V12 fase H: rooming di hotel (2026-11-17)

- **Yang berubah bagi pemain**:
  - **Rooming list di layar check-in** kini memuat rombongan yang sama dengan yang ditemui di perjalanan (lima kamar jamaah), bukan daftar nama contoh terpisah. Pemain sekamar dengan jamaah sejenis yang kamarnya masih punya tempat tidur kosong: pemain pria dengan Pak Rahmat, pemain wanita dengan Bu Fatimah dan Bu Nur. Kamar keluarga tidak pernah ditambahi pemain. Nomor kamar pemain tetap (512 di Madinah, 1207 di Tower Zamzam); tipe kamarnya mengikuti jumlah penghuni.
  - **Check-in rombongan** di bab 1 (`tibaMed`, lobi hotel Madinah) dan bab 6 (`zamzam`, lobi Tower Zamzam): rombongan masuk lobi saat pemain sampai di resepsionis. Setelah pemain check-in, penghuni satu kamar demi satu kamar berjalan ke lift dan tercatat berada di kamarnya (kamar jamaah berkursi roda lebih dulu). HUD menampilkan "Check-in rombongan: n dari 5 kamar sudah terisi". Tour Leader dan mutawwif tetap di lobi.
  - Keterangan NPC di HUD mengikuti: "menunggu rombongan" di lobi, lalu "beristirahat di kamar".
- **Logika** (`logic/rooming.ts`, murni, 8 uji): `groupRooming`, `stayFor` (menggantikan `roomingList`/`checkIn` contoh di `logic/hotel.ts`, yang dihapus bersama `mates`/`others` di `data/hotels.ts`), `ROOMING`, `roomingStage`, `enterLobby`, `nextRoom`, `checkInRoom` (lewat `checkInNpc` GroupDirector), `roomingStatus`, `roomingNote`.
- **Dunia**: `render/people/RoomingDriver.tsx` menjalankan check-in menurut waktu, di zona mana pun (bila pemain tidak di lobi, check-in berjalan tanpa digambar); `PartyNpcs` menggambar yang sedang berjalan ke lift (`partyMove`) dan kini tampil juga di lobi Tower Zamzam (`SPOTS.zlobi`). Tempat berdiri tiap orang sekarang tetap, jadi yang lain tidak bergeser saat sebagian pergi. Tour Leader diam di lobi Tower Zamzam disembunyikan selama rombongan beridentitas digambar. Misi lepas `zamzam` dan `tibaMed` (di luar perjalanan berbab) juga menampilkan rombongan.
- **Alat uji**: `?kamar=1.5` (kamar pertama langsung check-in, kamar berikutnya setengah jalan ke lift); `FAST` dipindah ke `render/people/pace.ts`.
- **Diperiksa**: 580 uji unit; autopilot `zamzam` (juga `&lambat=1`), `medinah`, `jeddah`, `belanja`, `journey` selesai; tangkapan layar lobi Tower Zamzam (rombongan berdiri, HUD "1 dari 5 kamar") dan lobi Madinah (dua jamaah berjalan ke lift); DOM layar check-in memuat lima kamar rombongan dan teman sekamar "Pak Rahmat".
- **Belum / batasan**: teman sekamar tidak digambar di dalam kamar pemain, dan kamar rombongan tidak diberi nama di pintu koridor; jamaah NPC tidak antre di meja resepsionis (langsung dari titik kumpul ke lift) dan tidak membawa koper; gerak ke lift hanya terlihat sebagai satu bingkai diam, dan di lobi Tower Zamzam yang berjalan ke lift tidak tertangkap kamera; kamar Tour Leader dan mutawwif tidak dimodelkan; di bab 1 rombongan baru terlihat di lobi (di bandara dan bus bandara masih penumpang tanpa nama); kedatangan lewat Jeddah (`tibaJed`) belum memakai rombongan; simpanan lama masih menyimpan nama teman sekamar contoh sampai pemain check-in lagi; jamaah yang beristirahat tidak turun lagi ke lobi selama bab itu; FPS di HP belum diukur.


## V12 fase J: jamaah terpisah dan bantuan (2026-11-17)

- **Yang berubah bagi pemain**: di misi rombongan, pada satu ruas jalan kaki seorang jamaah berhenti dan tertinggal.
  - **Terpisah** (misi `hari1` dan bab 3 `madinah`): Bu Fatimah tertinggal di dekat gerbang Masjid Quba saat rombongan kembali ke bus.
  - **Bantuan** (bab 4 `miqat`): Pak Rahmat berhenti karena lelah di pelataran Bir Ali saat rombongan kembali ke bus.
  - Rombongan meneruskan sampai halte atau parkir. Di sana hitungan kehadiran tidak lengkap, jadi boarding tidak dibuka; HUD dan menu halte menyebut siapa yang belum hadir.
  - Pemain bisa mendatangi jamaah itu (ditandai cincin kuning di lantai) dan menekan tombol interaksi untuk mengantarnya. Bila tidak, Tour Leader menjemputnya setelah rombongan menunggu 40 detik, jadi misi tidak pernah buntu.
  - Setelah ia kembali, boarding dibuka seperti biasa. Kartu penutup mengingatkan apa yang dilakukan bila pemain sendiri terpisah: berhenti dan kembali ke titik kumpul terakhir.
- **Logika** (`logic/incident.ts`, murni, 9 uji): `INCIDENTS`, `incidentFor`, `incidentAt`, `trigger` (peristiwa `lost` atau `needHelp` di mesin perilaku), `resolve` (`regrouped` atau `helped`), `openIncident`, `incidentNote`, `resolvedCard`. `logic/boarding.ts`: bila sebagian tidak lagi berjalan bersama, yang berjalan berhenti di titik kumpul dan GroupDirector menolak boarding sampai lengkap; yang tertinggal tidak menghentikan rombongan di tengah jalan.
- **Dunia**: `TourGroup` memicu kejadian saat Tour Leader melewati titiknya, menggambar jamaah itu di tempatnya berhenti, lalu berjalan kembali ke barisan; `MadinahPlayer` menambah titik interaksi di tempat itu.
- **Alat uji**: `?insiden=1` (kejadian langsung terjadi saat ruasnya dimulai), `?autopilot=…&insiden=bantu` (pemain otomatis mendatangi dan mengantar lewat titik interaksi yang sama); `#autotest` ditambah `bantu=`.
- **Diperiksa**: 589 uji unit; autopilot `hari1`, `madinah`, `miqat` selesai lewat kedua jalur (`bantu=1` diantar pemain, `bantu=0` dijemput Tour Leader), juga dengan `&lambat=1`; `journey` dan `tl` selesai; tangkapan layar Bu Fatimah di Quba dan Pak Rahmat di Bir Ali dengan keterangan HUD.
- **Belum / batasan**: tombol "Antar kembali ke rombongan" tidak terlihat di tangkapan layar atau DOM (Chrome headless tanpa autopilot terlalu sedikit memajukan waktu), hanya terbukti lewat autopilot `insiden=bantu`; jamaah itu langsung kembali ke barisan setelah tombol ditekan, tidak berjalan mengikuti pemain; pendampingnya (Bu Nur untuk Bu Fatimah) tidak ikut tertinggal atau menjemput; kejadian selalu sama (orang, tempat, ruas) di tiap permainan; tidak ada kejadian di bab lain, di Masjidil Haram, atau untuk pemain yang terpisah; penunjuk arah di HUD tetap menunjuk tujuan misi, bukan jamaah yang tertinggal; kejadian yang sudah terjadi tidak disimpan, jadi bisa terulang bila permainan dimuat ulang di ruas yang sama; teks kejadian belum ditinjau pembimbing; FPS di HP belum diukur.


## V12 fase K: percakapan dengan jamaah, pengemudi, resepsionis (2026-11-17)

- **Yang berubah bagi pemain**:
  - **Jamaah rombongan bisa diajak bicara**: di dekat seorang NPC rombongan (3 m) muncul tombol "Bicara dengan …". Ia menjawab tentang kegiatannya sekarang, keadaannya di perjalanan (kursi roda, berjalan pelan, mendampingi siapa), nomor kursinya di bus, dan kamarnya beserta teman sekamar. Setelah ia mulai bersiap ihram, ada pertanyaan tentang status ihramnya.
  - **Tour Leader** menjawab titik kumpul sekarang, apakah rombongan lengkap (menyebut nama yang belum hadir), dan apa yang dilakukan bila terpisah. **Mutawwif** mengarahkan pertanyaan manasik ke panel Tanya pembimbing.
  - **Resepsionis** di lobi Tower Zamzam dan lobi hotel Madinah ("Tanya resepsionis"): nomor kamar pemain, letak lift, jam sarapan contoh, kartu kamar hilang, arah ke masjid.
  - **Pengemudi** di dalam bus rombongan ("Bicara dengan pengemudi"): lama perjalanan, jumlah kursi, dan syarat berangkat.
- **Tanpa AI generatif**: tiap jawaban adalah kalimat tetap yang diisi dari data yang sama dengan dunia (keadaan NPC, manifest, rooming list, status ihram), jadi nomor kursi dan kamar yang disebut sama dengan di menu halte dan layar check-in. Tidak ada jawaban hukum fikih; isi percakapan tidak dicatat.
- **Logika** (`logic/npcTalk.ts`, murni, 12 uji): `talkFor` (kunci `npc:<id>`, `sopir`, `resepsionis:<hotel>`), `nowLine`, `travelLine`, `seatLine`, `roomLine`, `hotelForZone`. Percakapan misi yang lama (`TALKS`, `TL_TALKS`, `MW_TALKS`, `MIQAT_TALKS`) tidak diubah dan tetap didahulukan di langkah misinya.
- **Dunia**: tiga titik bicara baru di `HOTSPOTS`; `MadinahPlayer` menawarkan bicara dengan NPC terdekat bila tidak ada titik interaksi lain di dekat pemain; `ui/Talk.tsx` memakai `talkFor` sebagai cadangan.
- **Alat uji**: `?bicara=<kunci>` membuka percakapan; `#autotest` ditambah `bicara=` (NPC pertama yang tombol bicaranya sempat tersedia).
- **Diperiksa**: 601 uji unit; autopilot `journey`, `hari1`, `miqat`, `zamzam`, `medinah`, `nabawi`, `tl` selesai; di `hari1`, `zamzam` dan `miqat` tombol bicara tercatat tersedia (`bicara=npc:…`); DOM panel percakapan Pak Hasan, resepsionis Tower Zamzam dan pengemudi.
- **Belum / batasan**: menekan tombol "Bicara dengan …" tidak diuji dengan ketukan sungguhan (hanya ketersediaannya dan panelnya yang diperiksa terpisah); jamaah yang duduk di dalam bus dan yang sedang beristirahat di kamar tidak bisa diajak bicara; bicara dengan NPC kalah prioritas dari titik interaksi lain dalam 3,5 m (halte, pintu); NPC tidak menoleh ke pemain dan tidak ada gerak bicara; jawaban sama untuk semua bab kecuali bagian yang diisi dari data; resepsionis dan pengemudi tidak punya identitas di luar perannya; percakapan tidak dibacakan suara dan tidak masuk jurnal; mode Masjidil Haram utama (umrah) tidak punya percakapan ini; teks belum ditinjau pembimbing manasik.

## Expansion Pack modul 2: Haramain Railway (versi awal, 2026-11-18)

- **Misi baru `kereta`** ("Kereta cepat Haramain: stasiun Makkah → gerbong → stasiun Madinah", 9 langkah, `data/rail.ts`): masuk aula stasiun → ambil tiket di loket → pindai tiket di gerbang → tunggu panggilan naik → peron 2 → cari kursi di gerbong → perjalanan → turun di stasiun Madinah → pintu keluar. Dipilih dari daftar misi jamaah, dan menggantikan layar teks "Kereta cepat Haramain" di layar perjalanan Makkah → Madinah setelah umrah (pilihan bus tetap layar teks).
- **Tiga zona baru** (`stmk`, `kereta`, `stmd`): satu tata ruang stasiun generik untuk kedua kota (`render/transit/Station.tsx`: pelataran, aula dengan loket tiket dan gerai informasi, gerbang tiket, ruang tunggu berbangku, dua peron, rangkaian kereta di peron 2) dan interior gerbong dengan pemandangan gurun yang bergerak (`render/transit/TrainRide.tsx`). Dinding dan perabot punya tabrakan; letaknya di `config/rail.ts` dipakai penggambar dan uji yang sama.
- **UI**: setelah tiket diambil HUD menampilkan "Peron 2 · Gerbong 5 · Kursi 12A · Ekonomi (tiket contoh)"; papan peron 1 dan gerai informasi bisa dibaca; layar selesai menawarkan lanjut ke misi Masjid Nabawi. Simpan otomatis memakai mekanisme misi yang ada (mode dan langkah tersimpan).
- **Uji penerimaan**: 10 uji di `data/rail.test.ts` (urutan zona dan pintunya, tiket konsisten di semua teks, semua titik di dalam bangunan, lintasan keberangkatan dan kedatangan lurus antar-titik tanpa menembus dinding, perabot atau kereta); `?autopilot=kereta` selesai dari pelataran stasiun Makkah sampai pelataran stasiun Madinah; tangkapan layar aula, peron dan gerbong. 611 uji unit; autopilot `medinah`, `jeddah`, `hari1` diulang karena kode duduk di kendaraan ikut berubah.
- **Keterangan fakta**: jalur lewat Jeddah, bandara King Abdulaziz dan King Abdullah Economic City, jarak kira-kira 450 km, lama sekitar 2–3 jam, stasiun beberapa kilometer dari masjid. Semuanya ditulis sebagai perkiraan dan belum dicek ke sumber resmi.
- **Belum / batasan**: tata ruang stasiun dan gerbong rancangan interpretatif, bukan denah Haramain; tidak ada gerak kereta masuk atau keluar peron, pintu yang membuka, atau pemberhentian di stasiun antara (hanya disebut di kartu); gerbang tiket tidak punya palang fisik, jadi urutan hanya dijaga langkah misi; jadwal, harga, kelas dan pemesanan tiket tidak dimodelkan; rombongan beridentitas (V12) tidak ikut di misi ini dan penumpang lain tanpa nama; koper tidak dibawa; bus dari hotel ke stasiun dan dari stasiun ke hotel Madinah hanya disebut di kartu; arah sebaliknya (Madinah → Makkah) dan stasiun Jeddah atau bandara tidak ada; tidak masuk perjalanan berbab; tombol "Kereta cepat Haramain" di layar setelah umrah dan layar selesai misi tidak dibuka di peramban (hanya lolos pemeriksaan tipe; autopilot mencapai layar selesai); gerak dan kelancaran belum dilihat di HP.

## Expansion Pack modul 3: Makkah Historical Exploration (versi awal, 2026-11-18)

- **Misi baru `ziarahMk`** ("Ziarah sejarah Makkah: Jabal Nur (Gua Hira) → Jabal Tsur (Gua Tsur)", 8 langkah; sejak modul 4 menjadi 9 dengan pengantar mutawwif, `data/ziarahMk.ts`): halte bus di pelataran depan hotel Tower Zamzam → Jabal Nur: baca papan sejarah, daki jalur batu ke Gua Hira, turun → Jabal Tsur: papan sejarah, daki ke Gua Tsur, turun → kembali ke halte hotel. Dipilih dari daftar misi jamaah.
- **Dua zona baru** (`jabalnur`, `jabaltsur`) dengan pola lokasi ziarah Madinah (`Site`): halte, papan sejarah di kaki bukit, jalur daki berpagar (tanjakan 1:5, naik 12 m), teras berpagar, dan gua dengan papan nama (`render/makkah/HistoricHill.tsx`; ukuran di `config/makkahSites.ts`, dipakai penggambar dan uji yang sama). Jalur, teras, pagar dan bongkah gua punya tabrakan.
- **Halte bus ziarah sejarah** di pelataran depan hotel (zona `makkah`): tersedia di semua mode yang memakai pelataran itu (jelajah bebas Makkah, misi Tower Zamzam, bab perjalanan), dengan menu tujuan Jabal Nur, Jabal Tsur dan kembali ke Masjidil Haram. Menu bus ziarah Madinah tidak berubah.
- **Simpan**: tinggi pemain di jalur daki dan teras ikut tersimpan (`hillHeight`), supaya saat dilanjutkan pemain tidak muncul di dalam bukit.
- **Isi sejarah** (ringkas, belum ditinjau pembimbing): Gua Hira sebagai tempat Nabi ﷺ menyendiri dan turunnya wahyu pertama (lima ayat pertama Al-‘Alaq); Gua Tsur sebagai tempat Nabi ﷺ dan Abu Bakar berlindung tiga malam di awal hijrah (At-Taubah ayat 40). Tiap kartu gua menyatakan bahwa ini ziarah sejarah, bukan bagian dari rangkaian ibadah umrah atau haji. Kisah yang sanadnya diperdebatkan tidak dimuat.
- **Uji penerimaan**: 6 uji di `data/ziarahMk.test.ts` (urutan zona, halte dan tujuan bus, isi sejarah, halte tidak di dalam bangunan, ketinggian jalur menyambung dari tanah ke teras, lintasan langkah tidak melompat tinggi); `?autopilot=ziarahmk` selesai (mendaki dan turun di kedua bukit), juga saat dimulai dari tengah jalur daki dan dari teras; autopilot `zamzam`, `journey`, `mw`, `madinah`, `miqat`, `kereta` diulang; tangkapan layar kaki Jabal Nur, teras Gua Tsur dan halte; DOM menu halte. 617 uji unit.
- **Belum / batasan**: kedua bukit memakai bentuk yang sama, berskala kecil, dan bukan bentuk gunung sebenarnya (pendakian nyata sekitar satu jam atau lebih); gua digambar sebagai susunan balok, bagian dalamnya tidak bisa dimasuki; letak "beberapa kilometer di timur laut/selatan Masjidil Haram" ditulis sebagai perkiraan dan belum dicek ke sumber; penanda tujuan digambar di tanah walau tujuannya di teras; tidak ada jamaah lain, rombongan beridentitas, atau pemandu di lokasi; perjalanan bus tetap layar perpindahan; lokasi lain (Jabal Rahmah, Mina, museum) tidak ada; tidak masuk perjalanan berbab; layar selesai misi tidak dibuka di peramban; gerak mendaki dan kelancaran belum dilihat di HP.

## Expansion Pack modul 4: Madinah Historical Exploration (versi awal, 2026-11-18)

- **Misi baru `ziarahMd`** ("Ziarah sejarah Madinah terpandu: Baqi' → Masjid Qiblatain → Khandaq", 12 langkah, `data/ziarahMd.ts`): pengantar mutawwif di lobi hotel → jalan ke timur halaman Masjid Nabawi → Baqi' → halte → Masjid Qiblatain (penjelasan mutawwif di papan sejarah, dua penanda arah kiblat) → kawasan Khandaq (penjelasan mutawwif, penanda garis parit, masjid-masjid kecil di lereng Jabal Sala') → kembali ke hotel. Dipilih dari daftar misi jamaah.
- **Baqi' tidak dibuat ulang**: langkahnya adalah objek langkah `baqi` misi Masjid Nabawi yang sama (lokasi, kartu, dan varian karakter perempuan yang mendoakan dari luar pagar). Jalan ke sana dan ke halte memakai titik rute pulang misi Masjid Nabawi. Uji memeriksa bahwa objeknya identik dan tidak ada langkah Baqi' kedua.
- **Qiblatain dan Khandaq dimodelkan lebih lengkap** (`config/madinahSites.ts`, `render/madinah/Sites.tsx`): papan sejarah di tiap kawasan; di Qiblatain dua penanda arah kiblat (panah di lantai dan papan: kiblat lama ke utara, kiblat sekarang ke selatan); di Khandaq penanda garis parit melintang di selatan masjid. Papan dan penanda bisa dibaca di semua misi yang mengunjungi kawasan itu; mutawwif pemandu hanya tampil di misi ini. Lintasan misi rombongan `madinah` di kedua kawasan tidak terganggu (diuji).
- **Pengantar mutawwif di awal misi ziarah sejarah (modul 3 dan 4)**: langkah pertama kedua misi kini "Dengarkan pengantar mutawwif" (mutawwif berdiri di depan hotel Makkah dan di lobi hotel Madinah). Kalimatnya diambil dari **topik baru knowledge base `ziarahSejarah`** (`data/kb.ts`, berstatus belum ditinjau), tidak diketik ulang: "Ziarah ini adalah wisata sejarah untuk mengenal tempat-tempat bersejarah, bukan bagian dari ibadah umrah. Rangkaian umrah adalah ihram, tawaf, sa'i dan tahallul. Ziarah sejarah tidak menambah dan tidak mengurangi umrah." Kartu menampilkan "belum ditinjau pembimbing manasik · bukan rujukan resmi".
- **Akibat topik baru itu**: knowledge base sekarang sepuluh topik; Latihan manasik bertambah satu topik dengan dua soal; topik ditautkan ke bab cerita "Ziarah Madinah" (CH04) supaya aturan "tiap topik dipelajari di paling sedikit satu bab" tetap berlaku; panel Tanya pembimbing bisa menjawab dua pertanyaan baru tentangnya.
- **Semua isi sejarah tetap belum ditinjau**: tiap kartu sejarah modul 3 (papan dan gua) dan modul 4 (Qiblatain, kiblat, Khandaq, parit, Masjid Tujuh), serta papan yang bisa dibaca, kini memuat "(belum ditinjau pembimbing manasik)"; uji memeriksanya.
- **Uji penerimaan**: 12 uji di `data/ziarahMd.test.ts`; `?autopilot=ziarahmd` (12 langkah) dan `?autopilot=ziarahmk` (9 langkah) selesai; autopilot `madinah`, `nabawi`, `journey`, `miqat` diulang; tangkapan layar Qiblatain (dua papan kiblat, mutawwif di papan sejarah), Khandaq (penanda garis parit) dan pengantar mutawwif di depan hotel Makkah dengan tombol "Dengarkan pengantar mutawwif". 629 uji unit.
- **Belum / batasan**: Baqi' tetap hanya sampai pintu atau pagar luar, seperti di misi Nabawi, dan bagian dalamnya tidak dimodelkan; masjid di Qiblatain dan Khandaq masih bangunan generik tanpa interior; penanda kiblat dan garis parit adalah alat bantu, bukan benda atau hasil pengukuran sebenarnya; mutawwif pemandu diam di tempat dan tidak berjalan bersama pemain; rombongan beridentitas tidak ikut; jalan kaki hotel → Baqi' → halte cukup panjang (sekitar 700 m); pengantar dan penjelasan mutawwif tampil sebagai kartu, bukan panel percakapan atau suara; misi tidak masuk perjalanan berbab; layar selesai misi tidak dibuka di peramban; gerak dan kelancaran belum dilihat di HP.

## Umrah utuh: Belajar, Latihan, Jelajah (Tahap 2, 2026-12-23)

- **Masuk**: menu utama → "Umrah utuh: miqat sampai tahallul". Misi `miqat`, `keMakkah` dan `umrah` dirangkai tanpa kembali ke menu (`startUmrah` dan `flowNext` di `state/store.ts`). Status ihram dan catatan permainan (`run`) terbawa dan tersimpan.
- **Mode Belajar** dipandu penuh. **Mode Latihan** menyembunyikan penanda, hitungan, doa otomatis dan kalimat mutawwif; pemain sendiri yang menyatakan mulai dan selesai. "Butuh petunjuk" menampilkan panduan 15 detik dan dicatat. **Jelajah** membolehkan tawaf dan sa'i sukarela. Aturannya di `logic/learn.ts`.
- **Hijir Ismail** (`logic/hijr.ts`): kedua celahnya terbuka. Masuk lalu keluar lewat celah yang sama tidak apa-apa; menembus ke celah seberang membatalkan putaran itu saja.
- **Penjelasan kesalahan** (`data/kesalahan.ts`): yang keliru, kedudukannya, cara memperbaiki, perbedaan pendapat, dalil dan rujukan.
- **Panduan pria dan wanita, haid, rukun dan wajib** (`data/panduan.ts`), dari menu utama dan menu jeda.
- **Status peninjauan** (`data/review.ts`): semua materi berlabel "belum ditinjau pembimbing manasik". Hanya pemilik proyek yang mengubahnya: isi `DUA_DITINJAU` di `data/duas.ts`, atau `review` dan `reviewer` pada butirnya.
- **Uji main**: `?autopilot=utuh`, `?autopilot=utuhlatihan` dan `?autopilot=latihan` harus berakhir `laps=7 trips=7 screen=complete`. Alat lihat: `?salah=hijir`, `?panduan=haid`, `?utuh=1`, `?learn=latihan`.
- **Batasan**: jalan kaki dari hotel ke gerbang dilewati; keadaan haid berupa pilihan tindakan, bukan adegan; semua rujukan belum dicocokkan dengan kitabnya oleh pembimbing.

## Interior Masjidil Haram (2026-12-24)

- **Isi**: lengkungan riwaq di antara 768 tiang ruang salat, kapital, plafon berpanel, lengkung besar dan lampu gantung di lorong gerbang, lantai ubin, karpet hijau bergaris saf, sekat area salat pria dan wanita, papan gantung tiga bahasa bernomor pintu, 15 titik informasi, pagar kaca Safa dan Marwah, tonggak jalur kursi roda. Ukuran dan sumbernya di `docs/UKURAN.md`, foto rujukan di `referensi/interior/`.
- **Cara dibuat**: bentuk modul di `tools/rhino/interior.py` (Grasshopper, Rhino 9), tekstur dan bake cahaya di `tools/blender/build_interior_haram.py`, hasilnya satu berkas `public/assets/buildings/interior_haram.glb` (449 KB). Penataan di `data/haramInterior.ts`, digambar per zona oleh `render/haram/Interior.tsx` dengan instancing dan tiga tingkat detail.
- **Zona** (`config/haramZones.ts`): selatan, barat, utara, timur, Mas'a. Berkas interior baru diunduh bila pemain kurang dari 45 m dari bangunan; zona dipasang pada 70 m dan dilepas pada 90 m. Berkas ini tidak masuk muatan awal.
- **Cahaya**: cahaya tetap di-bake ke warna titik modul; hanya karakter yang menjatuhkan bayangan langsung.
- **Jalan otomatis di Mas'a**: saat sa'i pemain memakai lajur 5 m dari garis tengah (`saiSteer`); di luar sa'i, jalan yang memotong deret tonggak dibelokkan lewat tengah celah (`bollardAim`). Sebelum aturan kedua ada, misi jelajah tersangkut di tonggak saat pulang dari Marwah.
- **Uji main** (Chrome tanpa layar, build produksi): `?autopilot=sai`, `1`, `auto`, `interior` berakhir `screen=complete`; `jelajah` tuntas sampai kembali ke hotel. `?autopilot=walk` dari Gerbang Raja Abdulaziz, Umrah, Raja Fahd dan Fath ke Mataf, lalu Mataf ke Safa: semuanya sampai. Tiga percobaan menembus (sekat area salat, pilar lengkung lorong, pagar kaca Safa): semuanya tertahan.
- **Beban gambar** per sudut yang difoto (kualitas sedang, 1280 × 720): 134 sampai 387 draw call, 48 sampai 222 ribu segitiga; terberat di pintu Gerbang Raja Abdulaziz.
- **FPS terukur** (2026-12-24, laptop pemilik proyek: Chrome 159, Windows, grafis bawaan Intel UHD (0xA788), 32 inti CPU, jendela 1280 × 720, pratinjau Vercel commit `0ccfc48`, kualitas tetap "sedang"): Mataf tanpa interior 72; pintu Gerbang Raja Abdulaziz 62 (terendah 56); ruang salat selatan 68; Ka'bah dari lengkungan 75; pintu Gerbang Umrah 68; eskalator 66; lorong Gerbang Fath 64; jalan ke Mas'a 75; Safa 98; lajur dan lampu hijau 82; Marwah 102. Chrome memakai grafis bawaan, bukan kartu RTX di laptop itu. Berkas interior selesai terunduh 3,9 detik setelah halaman dibuka pada kunjungan pertama, 1,2 sampai 1,7 detik sesudahnya.
- **Tiruan HP di laptop yang sama** (jendela 412 × 915, CPU diperlambat 4 kali lewat alat pengembang): Mataf 43, ruang salat selatan 48, lajur Mas'a 47; kualitas turun sendiri ke "rendah". Ini bukan pengukuran HP: grafis tidak diperlambat.
- **Belum diuji**: FPS, waktu muat, dan pemakaian memori di HP Android sungguhan.
- **Batasan**: hanya lantai dasar yang punya interior; lantai atas dan atap masih seperti sebelumnya. Tata tiang mengikuti kisi 9 m permainan, bukan denah asli. Letak area salat pria dan wanita, sekat, dan titik informasi adalah penataan simulasi. Jalur kursi roda memakai tonggak bercelah, sedangkan di lokasi berpagar menerus. Tidak ada kaligrafi; bidang yang di aslinya bertulisan dibiarkan polos. Teks 15 titik informasi belum ditinjau pembimbing (`docs/TINJAUAN.md`, kode `F-info_…`).

## Sayap Raja Fahd menurut arsitektur aslinya, langkah 1a (2026-12-24)

Cabang `claude/haram-arsitektur-asli`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md`.

- **Yang diubah**: tiang lantai dasar sayap Perluasan Raja Fahd sekarang berdiri pada kisi 5 m yang searah sayap (sumbu panjang 55,84° dari timur), 714 tiang; sebelumnya 225 tiang pada kisi 9 m searah mata angin. Bangunan lama (538 tiang) masih kisi 9 m dan tetap ditandai perkiraan.
- **Sumber**: kisi lima meter dari Archnet (lewat kutipan pencarian, belum dibuka langsung); garis luar sayap, arah, menara, dan tiga kubah dari OpenStreetMap lewat Overture Maps 2026-12-16.0; 1.453 tiang untuk dua lantai dan luas lantai dasar 20.000 m² dari Saudipedia. Ruang salat sayap di permainan 20.566 m².
- **Perkiraan yang masih ada**: geseran kisi (dipilih supaya tiga kubah jatuh di tengah petak tiga kali tiga modul), lebar lorong tengah 15 m, ukuran lengkungan selain bentangnya, garis tengah tiang.
- **Modul baru**: `ih_riwaq5` dan `ih_plafon5` (bentang 5 m) dari Grasshopper di Rhino 9, cahayanya di-bake dalam susunan petak 5 m. `interior_haram.glb` menjadi 496 KB (sebelumnya 439 KB).
- **Ikut disusun ulang**: lorong Gerbang Raja Fahd mengikuti sumbu sayap lalu berbelok ke ujung lorong lama (simpul `g_fahd_nave`); lajur ke kaki ramp mengikuti kisi sayap (`ramp_lane_m`, `ramp_lane_s`); fasilitas lorong itu; sekat area salat (aturan baru: sekat 1,05 m dari sumbu tiang); lentera tiap 15 m; lampu gantung besar di lorong tengah; tiga kubah atap pindah ke letak peta; lantai dan plafon sayap berpola searah kisinya.
- **Uji**: `bun test` 751 lulus (11 baru di `config/haramFahd.test.ts`, ditambah penyesuaian uji lengkungan, lampu, sekat, zona salat, dan model). `bunx tsc --noEmit` bersih, `bun run build` berhasil.
- **Uji main** (Chrome tanpa layar, build produksi): `?autopilot=jelajah` dan `interior` berakhir `screen=complete`. `?autopilot=walk`: Gerbang Raja Fahd ke Mataf, Gerbang Umrah ke kaki ramp, Gerbang Raja Abdulaziz ke Mataf, Gerbang Umrah ke Mataf semuanya sampai; menembus sekat dan pilar lorong tertahan.
- **Beban gambar** (kualitas sedang, 1280 × 720): 150 sampai 421 draw call, 108 sampai 262 ribu segitiga; terberat di gerbang dilihat dari pelataran dan di lorong tengah dari gerbang. Batasnya 300 ribu.
- **FPS terukur** (2026-12-24, laptop pemilik proyek: Chrome 159, Windows, grafis bawaan Intel UHD (0xA788), 32 inti CPU, jendela 1280 × 720, pratinjau Vercel commit `9ed36f0`, kualitas tetap "sedang"): lorong tengah dari gerbang 60 (terendah 54); ruang salat searah deret tiang 88; ruang salat serong 67; tengah lorong 58 (terendah 55); gerbang dari pelataran 59. Pembanding: Mataf 73, ruang salat selatan (bangunan lama) 62.
- **Tiruan HP di laptop yang sama** (412 × 915, CPU diperlambat 4 kali): ruang salat sayap 61, tengah lorong 48, Mataf 48; kualitas turun sendiri ke "rendah". Bukan pengukuran HP.
- **Belum diuji**: HP Android sungguhan.
- **Belum dikerjakan (langkah 1b)**: tinggi lantai dasar 9,80 (masih 9,0); lantai atas sayap masih kisi 18 m; kubah belum terlihat dari dalam (tambur 32 jendela); dua kompleks eskalator belum di letak peta; ramp masih penempatan simulasi dan kakinya masuk 14,5 m ke dalam sayap; zona salat di sayap hanya 82% tempatnya terpakai karena tiang lebih rapat.

## Sayap Raja Fahd menurut arsitektur aslinya, langkah 1b (2026-12-24)

Cabang `claude/haram-arsitektur-asli`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Langkah 1b".

- **Tinggi lantai**: lantai atas dan teras serambi naik dari 9,5 ke 9,80 m (Saudipedia: tinggi lantai dasar sayap Raja Fahd); plafon lantai dasar dari 9,0 ke 9,20 m (pelat 0,6 m, perkiraan). Ikut berubah: modul tiang dan lengkung di `masjid.glb`, semua modul interior, tangga (52 anak tangga), ramp (1:6,8), eskalator, lift, lampu.
- **Lantai atas sayap**: 706 tiang menerus dari kisi 5 m lantai dasar (sebelumnya kisi 18 m), 1.316 lengkungan `riwaq5a` setinggi ruangnya (awal 6,2, puncak 8,6, plafon 11,15 di atas lantai), 706 kapital dan 610 plafon berpanel dari modul lantai dasar yang digeser ke atas. Dua lantai menjadi 1.420 tiang; sumber menyebut 1.453.
- **Kubah dari dalam**: tiga petak 15 × 15 m terbuka di plafon lantai atas, tanpa tiang di dalamnya. Modul `ih_kubah` dari Grasshopper: ceruk peralihan, tambur dengan 32 jendela lengkung berpendar, pelipit emas, cangkang dengan cincin dan medali emas; puncak 10 m di atas plafon. Cahayanya di-bake.
- **Hemat gambar**: isi lantai atas sayap hanya digambar selama pemain berada di lantai atas atau teras; interior lantai dasar tidak digambar saat itu.
- **Uji**: `bun test` 760 lulus (9 uji baru: tinggi lantai, tiang lantai atas, petak kubah, lengkungan dan plafon lantai atas, pembagian zona, ukuran model kubah dan jumlah jendelanya). `bunx tsc --noEmit` bersih, `bun run build` berhasil. `interior_haram.glb` 622 KB (sebelumnya 496 KB).
- **Uji main** (Chrome tanpa layar, build produksi): `?autopilot=interior`, `jelajah`, `sai` dan `1` berakhir `screen=complete`. `?autopilot=walk`: naik ramp lalu berjalan ke bawah kubah tengah sampai; eskalator naik ke teras sampai; berjalan di lantai atas ke kubah samping sampai; menembus tiang lantai atas tertahan; Gerbang Raja Fahd ke Mataf dan Gerbang Umrah ke kaki ramp tetap sampai; menembus sekat tetap tertahan.
- **Beban gambar** (kualitas sedang, 1280 × 720): lantai atas 52 sampai 177 ribu segitiga; terberat tetap gerbang dilihat dari pelataran, 258 ribu (batas 300 ribu).
- **FPS terukur** (2026-12-24, laptop pemilik proyek: Chrome 159, Windows, grafis bawaan Intel UHD (0xA788), jendela 1280 × 720, pratinjau Vercel commit `4004699`, kualitas "sedang"): lantai atas, kubah tengah dari lorong 95; ruang salat lantai atas searah deret tiang 79 (terendah 75); kubah samping 88; lantai atas dengan kamera permainan biasa 67 (terendah 63); teras di atas serambi 73. Lantai dasar: lorong tengah dari gerbang 55 (terendah 51); ruang salat 88; gerbang dari pelataran 68. Pembanding Mataf 72.
- **Tiruan HP di laptop**: tidak terukur kali ini (jendela Chrome tertutup jendela lain sehingga hitungannya berhenti di 1 bingkai per detik; angka itu bukan hasil ukur).
- **Belum diuji**: HP Android sungguhan.
- **Belum sesuai sumber**: squinch muqarnas di sudut petak kubah masih ceruk polos; tinggi tambur, bentuk cangkang, dan ukuran lengkungan lantai atas masih perkiraan; lampu gantung di bawah kubah belum ada; karpet lantai atas sayap masih berpola searah mata angin; tiang lantai atas memakai modul bangunan lama yang dirampingkan.
- **Dipisahkan menjadi langkah 1c**: dua kompleks eskalator di letak peta (bangunan baru di luar dinding sayap, jalur dan tabrakan baru; letak kompleks kedua belum ada di peta).

## Sayap Raja Fahd menurut arsitektur aslinya, langkah 1c (2026-12-24)

Cabang `claude/haram-arsitektur-asli`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Langkah 1c".

- **Sumber**: halaman Kantor Berita Saudi (spa.gov.sa/819824) dibuka langsung setelah situsnya diizinkan pemilik proyek: perluasan Raja Fahd punya satu bangunan eskalator di utara, satu di selatan, dan dua eskalator dalam. Tapak dan tinggi dari OpenStreetMap lewat Overture Maps. Situs Presidensi Haramain (gph.gov.sa) memutus sambungan dari lingkungan kerja ini, jadi belum terbaca.
- **Dua bangunan eskalator** (`config/haramEscalators.ts`, `render/haram/EscalatorBlocks.tsx`): berdiri 7,3 m (selatan) dan 5,8 m (utara) di luar dinding ujung sayap, tinggi 25 m, fasad memakai modul bangunan utama. Masuk dari pelataran; empat lajur eskalator (dua naik, dua turun) miring 30° ke lantai atas; bordes, galeri, lalu jembatan tertutup ke ruang salat lantai atas. Pintu jembatan berada di sumbu tiga kubah, tepat di antara dua deret tiang.
- **Penghalang dan kamera**: dinding, inti tertutup, pagar galeri, pelat lantai atas dan bidang miring eskalator punya penghalang. Kulit luar blok hanya terlihat dari luar dan disembunyikan selama pemain di dalam, supaya kamera tetap melihat ke dalam; isi blok tidak digambar dari jarak lebih dari 150 m; perlengkapan atap bangunan utama disembunyikan selama pemain di lantai atas blok.
- **Jalur**: graf navigasi mendapat rute pelataran – pintu masuk – eskalator – bordes – galeri – jembatan – bawah kubah tengah untuk tiap blok, lajur lantai atas di sumbu kubah yang menghubungkan kedua pintu jembatan, dan sambungan ke ruang salat lantai atas bangunan lama. Dua tujuan baru di daftar tujuan: tiap bangunan eskalator, dan ruang salat lantai atas di bawah kubah tengah.
- **Papan arah** tiga bahasa (Arab, Inggris, Indonesia): di atas pintu masuk, di kaki eskalator naik, di puncak eskalator turun, di ujung galeri, dan di atas tiap pintu jembatan di dalam ruang salat.
- **Uji**: `bun test` 766 lulus (6 uji baru di `config/haramEscalators.test.ts`: letak dan tapak, sumbu pintu, lajur dan kemiringan, lantai atas blok, halangan NPC, rute naik dan turun). `bunx tsc --noEmit` bersih, `bun run build` berhasil.
- **Uji main** (Chrome tanpa layar, build produksi): `?autopilot=interior`, `jelajah`, `sai` dan `1` berakhir `screen=complete`. `?autopilot=walk`: dari pelataran naik lewat blok selatan sampai bawah kubah, sampai; sama lewat blok utara, sampai; turun lewat blok selatan dan utara sampai pelataran, sampai; pelataran selatan ke pintu blok selatan, sampai; menembus dinding luar blok, tertahan; melompati pagar galeri ke sumur eskalator, tertahan; menembus dinding di bawah jembatan, tertahan. Tujuh jalur langkah 1b diulang, hasilnya sama.
- **Beban gambar** (kualitas sedang, 1280 × 720): di dalam dan di sekitar blok 59 sampai 224 ribu segitiga; terberat tetap gerbang Raja Fahd dari pelataran, 260 ribu (batas 300 ribu).
- **FPS terukur** (2026-12-24, laptop pemilik proyek: Chrome 159, Windows, grafis bawaan Intel UHD (0xA788), jendela 1280 × 720, pratinjau Vercel commit `1452f22`, kualitas "sedang"): blok selatan dari pelataran 80; pintu masuk setinggi mata 64; lobi dengan kamera permainan 66; bordes dengan kamera permainan 54; jembatan ke ruang salat 57; pintu jembatan dilihat dari ruang salat lantai atas 102; blok utara dari pelataran 76; sayap dan blok selatan dari jauh 55 (terendah 43); gerbang Raja Fahd dari pelataran 63 (terendah 51); Mataf sebagai pembanding 54.
- **Belum diuji**: HP Android sungguhan; tiruan HP di laptop tidak diukur kali ini.
- **Belum sesuai sumber atau masih perkiraan**: jumlah lajur per bangunan dan susunan di dalamnya; lantai ketiga (atap) bangunan eskalator belum bisa didatangi; tinggi blok utara disamakan dengan blok selatan; letak dua eskalator dalam belum bersumber, jadi sepasang eskalator lama di sisi barat tetap sebagai penempatan simulasi; sudut tapak yang terpotong di peta digambar siku.
- **Catatan perilaku**: bidang miring eskalator bisa diinjak, jadi pemain bisa berjalan melawan arah eskalator; pijakan otomatis hanya ada di ujung yang benar.


## Cincin perluasan Saudi pertama menurut arsitektur aslinya, langkah 2 (2026-12-24)

Cabang `claude/haram-arsitektur-asli`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Langkah 2".

- **Sumber**: garis bangunan OpenStreetMap (lewat Overture Maps) memberi arah empat belas sisi cincin dan panjangnya, yang ternyata kelipatan ±15,1 m; foto Wikimedia Commons dari Menara Jam dipakai menghitung lengkung fasad (satu lengkung besar per modul). Halaman Al-Jazirah, Wikipedia bahasa Arab, Makkawi, kingsaud.org dan dua halaman Kantor Berita Saudi dibuka langsung setelah situsnya diizinkan pemilik proyek. Tidak ada sumber tertulis yang menyebut jarak tiang di dalam cincin.
- **Tata tiang** (`config/haram.ts`: `RING`, `RING_SIDES`, `ringSide`, `ringMitre`, `hallCells`): 775 tiang bangunan lama berdiri dalam deret sejajar sisi cincin tempatnya berada, tiap setengah modul (7,39 sampai 7,88 m sepanjang deret, 7,55 m antarderet); deret dua sisi yang bertetangga bertemu di tiang sudut pada garis bagi (113 tiang). Sebelumnya 538 tiang pada kisi 9 m searah mata angin. Tiap tiang mencatat tetangganya di deret yang sama dan di deret berikutnya (`nx`), yang dipakai lengkungan dan plafon.
- **Lantai atas**: 38 lengkung besar yang menghadap Mataf, satu per modul; modul `lengkung2` di `masjid.glb` dibangun ulang berbentang 15,1 m (`tools/blender/build_tahap2.py`, lalu dikompres meshopt). Tiang lantai atas bangunan lama 164, menerus dari tiang lantai dasar di garis modul (`upperOldCells`).
- **Yang ikut menyesuaikan** (`data/haramInterior.ts`, `data/haramDecor.ts`): 1.306 lengkungan dan 363 plafon berpanel memakai modul bentang 9 m yang diregangkan per benda ke jarak tiangnya; kapital diputar mengikuti deretnya; 173 lentera lantai dasar dan 106 lampu gantung lantai atas di tengah petak; sekat area salat bergeser di sepanjang busurnya bila terhalang tiang; papan informasi eskalator digeser 1,7 m.
- **Yang dikosongkan dari tiang** (penataan simulasi): lorong gerbang, tepi Mataf, kaki tangga dan eskalator, serta dua lajur jalan (`LANES`): lajur dari Gerbang Umrah ke ramp, dan lajur lantai atas di sisi barat.
- **Uji**: `bun test` 777 lulus. Berkas baru `config/haramRing.test.ts` (9 uji: arah sisi dan dua sistem siku 45°, panjang sisi kelipatan modul, kaki lengkung satu per modul, deret sejajar sisi, tiang sudut di garis bagi, jarak minimum 3,6 m, aturan lorong dan Mataf, tetangga tiang, tiang lantai atas); uji tiang padat di `data/haramInterior.test.ts`; uji bentang `lengkung2` di `render/haram/masjidModel.test.ts`; uji lama kisi 9 m ditulis ulang. `bunx tsc --noEmit` bersih, `bun run build` berhasil (muatan inti 4,9 MB, 10 model 6,2 MB).
- **Uji main** (Chrome tanpa layar, build produksi): `?autopilot=interior`, `jelajah`, `sai` dan `1` berakhir `screen=complete`. `?autopilot=walk`: menyusur lorong di antara deret tiang barat laut, sampai; dari Gerbang al-Fath dan Gerbang al-Quds ke Mataf, sampai; lantai atas ke teras lewat lengkung besar, sampai; menabrak kaki lengkung besar, tertahan; berjalan ke tiang lantai dasar dan lantai atas, berhenti di permukaan tiang (1,1 m dan 0,8 m dari pusatnya). Kasus langkah 1b dan 1c diulang: hasilnya sama.
- **Beban gambar** (kualitas sedang, 1280 × 720): 81 sampai 266 ribu segitiga; terberat tetap gerbang Raja Fahd dari pelataran (batas 300 ribu).
- **FPS terukur** (2026-12-24, laptop pemilik proyek: Chrome 159, Windows, grafis bawaan Intel UHD (0xA788), jendela 1280 × 720, pratinjau Vercel commit `5d95d1b`, kualitas "sedang"): Mataf 81; Mataf menghadap lengkung besar 85; dari atas 69; ruang salat barat laut setinggi mata 66; garis sudut utara 60; sisi utara dengan kamera permainan 52 (terendah 50); lantai atas barat laut 72; lengkung besar dari dalam 64; sisi timur 68; gerbang Raja Fahd dari pelataran 66. Semua di atas target 30.
- **Belum diuji**: HP Android sungguhan; tiruan HP di laptop tidak diukur kali ini.
- **Belum sesuai sumber atau masih perkiraan**: jarak tiang di dalam cincin (setengah modul) dan tiang lantai atas tiap satu modul; lengkungan memakai modul 9 m yang diregangkan, jadi lengkung di bentang pendek (dekat tiang sudut, sampai 3,8 m) tampak lebih runcing dan yang panjang lebih landai; petak di sekitar garis sudut tidak berplafon panel; riwaq lama di tepi Mataf masih berpetak 5,6 m (di foto ±5 m, tiga lengkung per modul); tinggi awal dan puncak lengkung besar; dua eskalator dalam belum dipindah ke kedua sisi Gerbang Raja Fahd; ukuran tiang sayap dari Al-Jazirah belum diterapkan; lisensi foto acuan belum dicocokkan (fotonya tidak dipakai di permainan).

## Masjid Nabawi menurut arsitektur aslinya: telaah sumber (2026-12-24)

Cabang `claude/nabawi-arsitektur-asli` (berangkat dari `claude/haram-arsitektur-asli`). Belum ada kode yang diubah; hasilnya `docs/ARSITEKTUR-NABAWI.md`.

- **Sumber yang dibuka langsung**: lima halaman Saudipedia tentang Masjid Nabawi, Wikipedia bahasa Arab, Al-Jazirah 2008, dan garis bangunan OpenStreetMap lewat Overture Maps.
- **Temuan utama**: denah di permainan terlalu disederhanakan. Bangunan lama aslinya badan tersendiri 94,9 × 175,4 m yang memuat kedua halaman dalam (di permainan hanya 94 × 40); sayap Raja Fahd mengelilinginya dengan kisi tiang 6 m dan 27 petak kubah 18 × 18 (di permainan kisi 18 m); tinggi ruang 12,55 dan awal lengkung 5,6.
- **Uji silang**: luas di peta (98.094; 16.605; 81.489 m²) cocok dengan sumber (98.326; 16.326; 82.000) dalam 2%; titik kisi 6 m di dalam sayap ±2.120 setelah dikurangi petak kubah, sumber menyebut 2.104 dan 2.028 tiang.
- **Belum terbaca**: halaman model TurboSquid dari pemilik proyek (menolak pembukaan otomatis) dan foto udara Wikimedia Commons (dibatasi, kode 429). Letak 27 kubah geser karena itu masih perkiraan.
- **Rencana**: empat langkah di `docs/ARSITEKTUR-NABAWI.md` bagian "Urutan pengerjaan"; menunggu persetujuan pemilik proyek sebelum langkah 1.


## Masjid Nabawi langkah 1: denah dan perluasan Raja Fahd (2026-12-24)

Cabang `claude/nabawi-arsitektur-asli`, commit `619999f`. Rinciannya di `docs/ARSITEKTUR-NABAWI.md` bagian "Langkah 1"; ukuran dan sumbernya di `docs/UKURAN.md` Tahap 6, sumber [48]–[50].

- **Yang berubah**: `config/madinah.ts` (`MQ` dengan ukuran peta, `NB_BAY`, `OLD_WALLS`, sumbu gerbang di tengah petak), `render/madinah/domes.ts` (27 petak kubah sebagai nomor petak kisi), `render/madinah/nabawiModules.ts` (kisi 6 m, bangunan lama, lengkung, plafon, atap), `Nabawi.tsx`, `NabawiParts.tsx`, `data/nabawiRef.ts`, `tools/blender/build_tahap6_nabawi.py` dan `nabawi.glb` (1.050 KB).
- **Angka**: 1.998 tiang perluasan (sumber 2.028 dan 2.104), 246 tiang bangunan lama (sumber 232 tiang lepas), 21 tiang sementara di bagian Utsmani, 4.155 lengkung, 2.375 petak langit-langit, 27 kubah geser, 23 pintu.
- **Uji**: `bun test` 786 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil (inti 4,9 MB, 10 model 6,1 MB). Uji baru `render/madinah/nabawiPlan.test.ts` (9 uji).
- **Uji main otomatis**: `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw` semuanya `screen=complete` tanpa galat. Uji ini memeriksa alur misi, bukan tabrakan saat berjalan.
- **Segitiga per layar** (batas 300.000): 90.000 sampai 226.000; terberat pandangan dari Gerbang Raja Fahd ke dalam.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `619999f`: pelataran selatan 64; depan dari selatan 80; depan Gerbang Raja Fahd 65; dari atas 84; dari atas miring 84; lorong sayap barat 54; bawah kubah geser 74; dari Gerbang Raja Fahd ke dalam 52 (terendah 51); dalam sayap dengan kamera permainan 70; pintu bangunan lama 63; halaman dalam 62; bagian Utsmani 69.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; berjalan langsung menembus tiap pintu (yang ada uji hitung: bukaan pintu bebas dari dinding padat dan tiang).
- **Menyimpang dari rencana**: lengkung dan plafon dibuat dengan skrip Blender, belum lewat Grasshopper.
- **Sisa untuk langkah berikutnya**: tata ruang bangunan lama yang sebenarnya (langkah 2), gerbang dan menara di letak peta (langkah 3), pelataran (langkah 4); letak 27 kubah dibetulkan begitu ada foto udara atau denah.

## Masjid Nabawi langkah 2: bangunan lama (2026-12-24)

Cabang `claude/nabawi-arsitektur-asli`. Rinciannya di `docs/ARSITEKTUR-NABAWI.md` bagian "Langkah 2"; ukuran dan sumbernya di `docs/UKURAN.md` Tahap 6, sumber [51]–[55].

- **Yang berubah**: `config/madinah.ts` (`DOME` di titik peta, `OT_BAY`, `CHAMBER` 16 × 15, `RAWDAH`, `MIMBAR`, `MUWAJAHAH_Z`, empat pintu bagian Utsmani di tengah lorong), `data/nabawiOld.ts` (baru: mihrab, tiang bernama), `render/madinah/nabawiModules.ts` (kisi Utsmani, petak berkubah, kubah atap), `Nabawi.tsx`, `data/madinahMission.ts` (rute Nabawi), `data/nabawiRef.ts`, `tools/blender/build_tahap6_nabawi.py` dan `nabawi.glb` (1.077 KB).
- **Modul baru**: `nb_tiang_lama`, `nb_plafon_kubah`, `nb_mihrab`; `nb_hujrah` dikecilkan dari 22 × 26 ke 16 × 15 m.
- **Angka**: 157 tiang bagian Utsmani, 230 tiang perluasan Saudi pertama, 1.998 tiang perluasan Raja Fahd, 4.390 lengkung, 127 petak langit-langit berkubah, 127 kubah atap.
- **Uji**: `bun test` 792 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil (inti 4,9 MB, 10 model 6,2 MB). Enam uji baru di `render/madinah/nabawiPlan.test.ts`.
- **Uji main otomatis**: `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw` semuanya `screen=complete` tanpa galat.
- **Segitiga per layar** (batas 300.000): 106.000 sampai 190.000 di dua belas pandangan bangunan lama.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `38d88c3`: depan dari selatan 91; dari atas 93; dari atas miring 92; Raudhah dari utara 70 (terendah 68); lorong Muwajahah 83; pagar kamar makam dari Raudhah 77; mihrab dan mimbar 78 (terendah 72); langit-langit berkubah 86; batas perluasan Saudi dan bagian Utsmani 76; halaman dalam 70; riwaq perluasan Saudi pertama 68; Raudhah dengan kamera permainan 71.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; berjalan langsung dengan tangan di lorong Raudhah (yang ada uji hitung rute dan uji main otomatis).
- **Menyimpang dari rencana**: modul dibuat dengan skrip Blender, belum lewat Grasshopper. Dakkat al-Aghawat tidak dibuat karena tidak ada ukuran bersumber.

## Masjid Nabawi langkah 3: gerbang dan menara (2026-12-24)

Cabang `claude/nabawi-arsitektur-asli`. Rinciannya di `docs/ARSITEKTUR-NABAWI.md` bagian "Langkah 3"; ukuran dan sumbernya di `docs/UKURAN.md` Tahap 6, sumber [56].

- **Yang berubah**: `config/madinah.ts` (`BIG_GATES`, `GATE`, `ESCALATORS`, `MINARETS` di letak peta, pintu baru, `solidRuns` dengan lebar celah per pintu), `render/madinah/nabawiModules.ts` (gerbang besar, serambi, tabrakan pintu, bangunan eskalator, menara), `Nabawi.tsx`, `data/madinahMission.ts` (keluar lewat Bab al-Baqi' lurus dari lorong Muwajahah), `data/nabawiRef.ts`, `tools/blender/build_tahap6_nabawi.py` dan `nabawi.glb` (1.211 KB).
- **Modul baru**: `nb_gerbang5`, `nb_gerbang3`, `nb_gerbang_fahd`, `nb_eskalator`. `menara_nb60` dihapus.
- **Angka**: 9 gerbang besar dengan 41 pintu, 17 portal tunggal, 50 tiang serambi, 1.995 tiang perluasan, 230 tiang perluasan Saudi pertama, 164 tiang bagian Utsmani, 125 kubah kecil, 10 menara, 4 bangunan eskalator.
- **Uji**: `bun test` 796 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil (inti 4,9 MB, 10 model 6,3 MB). Empat uji baru di `render/madinah/nabawiPlan.test.ts`.
- **Uji main otomatis**: `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw` semuanya `screen=complete` tanpa galat.
- **Segitiga per layar** (batas 300.000): 87.000 sampai 163.000 di dua belas pandangan gerbang, menara dan eskalator.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `e4362f8`: Gerbang Raja Fahd dari depan 82; setinggi mata 83; gerbang utama barat 86; gerbang berpintu tiga di selatan 110; serambi gerbang dari dalam 98 (terendah 91); dari atas 87; dari atas miring sisi utara 84 (terendah 82); menara sisi kiblat dari selatan 122; kaki menara Bab as-Salam dari dalam 88; bangunan eskalator barat 87; bangunan eskalator tenggara 90 (terendah 85); gerbang utama timur 98 (terendah 92).
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; berjalan dengan tangan melewati tiap pintu (yang ada uji hitung: tiap pintu bebas dari dinding, pilar, menara pintu dan tiang sejauh 4 m di luar sampai 14 m di dalam).
- **Catatan uji**: uji jalur NPC Masjidil Haram (`data/haramUpper.test.ts`) diberi batas waktu 30 detik, karena di mesin kerja yang sedang lambat ia melewati batas bawaan 5 detik; isinya tidak diubah dan tetap lulus.
- **Menyimpang dari rencana**: modul dibuat dengan skrip Blender, belum lewat Grasshopper.

## Masjid Nabawi langkah 4: pelataran (2026-12-24)

Cabang `claude/nabawi-arsitektur-asli`. Rinciannya di `docs/ARSITEKTUR-NABAWI.md` bagian "Langkah 4"; ukuran dan sumbernya di `docs/UKURAN.md` Tahap 6.

- **Yang berubah**: `config/madinah.ts` (`PLAZA_RING`, `FENCE_GATES`, `fenceRuns`, `SERVICES`; `FENCES` dihapus), `render/madinah/domes.ts` (27 kubah geser di letak peta), `render/madinah/nabawiModules.ts` (pagar, pilar gerbang, bangunan layanan, papan nomor, 250 payung), `Nabawi.tsx`, `parts.tsx` (`NearPlaques`: papan hanya dipasang selagi kamera lebih dekat dari 95 m), `ui/MadinahUi.tsx` (peta mengikuti garis pagar), `data/madinahMission.ts` (tiga rute), `data/nabawiRef.ts`, `tools/blender/build_tahap6_nabawi.py` dan `nabawi.glb` (1.247 KB).
- **Modul baru**: `nb_layanan` (1.014 / 314 / 34 segitiga), `nb_pilar` (70 / 30 / 10).
- **Angka**: garis pagar 13 titik, 48 gerbang pagar bernomor, 92 pilar, 58 ruas pagar padat, 36 bangunan layanan, 168 papan nomor, 250 payung, 27 kubah geser.
- **Rute misi yang disesuaikan**: `halaman` lewat tengah Gerbang 369 (x −3,4); `salam` lewat z 20 (sebelumnya z 36, menembus bangunan layanan 205); titik `kubah` pindah ke (80; −14) supaya garis lurus ke Baqi' lewat tengah Gerbang 359–360. Susunan langkah tidak berubah, jadi simpanan lama tetap terbaca.
- **Uji**: `bun test` 800 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil (inti 4,9 MB, 10 model 6,3 MB). Empat uji baru di `render/madinah/nabawiPlan.test.ts`; uji rute di `tahap6Model.test.ts` sekarang juga memeriksa pagar, pilar dan bangunan layanan.
- **Uji main otomatis**: `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw` semuanya `screen=complete`. Pada putaran pertama `ziarahmd` tersangkut di pagar timur yang baru; rutenya dibetulkan lalu diulang.
- **Segitiga per layar** (batas 300.000): 75.000 sampai 192.000 di dua belas pandangan pelataran; panggilan gambar paling banyak 277.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `aa6314d`: dari atas 105 (terendah 98); dari atas miring sisi selatan 104; Gerbang 369 setinggi mata 100; bangunan layanan 205 setinggi mata 100; bangunan layanan 203 dari depan 101; di bawah payung setinggi mata 97; pelataran tenggara dari atas 96 (terendah 92); Gerbang 359–360 setinggi mata 98 (terendah 95); lekuk utara Gerbang 332–336 90; atap dan 27 kubah geser 88; pelataran barat bangunan 216 113; pagar di sudut tenggara masjid 103.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; berjalan dengan tangan melewati tiap gerbang pagar.
- **Menyimpang dari rencana**: kubah geser (bagian langkah 1) ikut dibetulkan di sini karena letaknya baru terbaca dari peta. Modul dibuat dengan skrip Blender, belum lewat Grasshopper.

## Masjidil Haram langkah 3: tinggi ruang Mas'a 11,75 m (2026-12-24)

Cabang `claude/haram-langkah-3-masaa`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Langkah 3". Sebelum langkah ini, `main` dimajukan ke commit `f40dae2` (interior Masjidil Haram, langkah 1a sampai 2, dan Masjid Nabawi langkah 1 sampai 4) dan sudah tayang di manasik.kloterin.id pada 2026-12-24.

- **Tinggi ruang**: `CEIL_H` di `render/haram/masaaModules.ts` dan `H` di `tools/blender/build_tahap3.py` menjadi 11,75 (sebelumnya 9,6). Sumber: Saudipedia, "The height of the Masa'a is 11.75 m"; halaman dibuka lagi hari ini.
- **Model** (`public/assets/buildings/masaa.glb`, 412 KB): tiang tepi 11,15 (kepala tiang ikut naik), dinding dalam 8 × 11,75 (panel lama sampai 9,6, di atasnya jalur polos; pita emas 10,45 sampai 10,90), plafon di 11,75 dengan balok turun 0,6, lampu hijau 10,90. Jumlah segitiga per modul tidak naik kecuali dinding (+2).
- **Ambang sisi barat**: karena plafon ruang masjid tetap 9,20 (lantai atas 9,80), di atas bukaan ke ruang masjid sekarang ada ambang batu berpita emas dari 9,20 sampai 11,75 (`fasciaRuns`, digambar di `render/Masaa.tsx`).
- **Papan lajur** "Ke Marwah" dan "Ke Safa" tetap 7,4 dari lantai dan sekarang bergantung pada dua batang sampai plafon.
- **Tidak diubah**: tabrakan, lajur, jalur kursi roda, kerumunan sa'i, gerbang, rute, hitungan sa'i. Lantai atas Mas'a belum dibangun.
- **Uji**: `render/haram/masaaModel.test.ts` bertambah satu uji (tinggi ruang, dinding, plafon, lampu, ambang); `bun test` 801 lulus, 0 gagal; `tsc` bersih; build lulus (inti 4,9 MB, 10 model 6,3 MB).
- **Uji main otomatis**: `sai` dan `latihan` selesai (`screen=complete`, 7 lintasan).
- **Segitiga per layar** (batas 300.000): 50.000 sampai 281.000 di sembilan pandangan Mas'a; yang terbanyak pandangan dari bawah plafon ke sepanjang lintasan (281.000, 426 panggilan gambar).
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `e5aeb56`: dari Safa ke arah Marwah setinggi mata 87; dari bawah plafon sepanjang lintasan 88; ke barat (ruang masjid dan Ka'bah) 64; ke Bab As-Salam 92; lampu hijau 82; Marwah 103; dari ruang masjid ke Mas'a 66; kamera permainan di tengah lintasan 91; dari atas 85. Semua di atas target 30.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; berjalan dengan tangan sepanjang tujuh lintasan.

## Masjidil Haram langkah 4: empat dinding Ka'bah dan pintunya (2026-12-24)

Cabang `claude/haram-langkah-4-kabah`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Langkah 4". Langkah 3 (ruang Mas'a 11,75 m, commit `6f53cc4`) sudah tayang di manasik.kloterin.id pada 2026-12-24.

- **Bentuk**: `KAABA_SIDES` dan `KAABA_CORNERS` di `config/world.ts`. Dinding pintu 11,68; dinding Hijir 9,90; barat daya 12,04; tenggara 10,18 (Saudipedia, ukuran Universitas Umm al-Qura). Sudut-sudutnya 88,3° sampai 91,7°: dipilih segi empat yang paling mendekati siku karena sumber tidak menyebut sudut.
- **Pintu**: 1,71 × 3,18, ambang 2,22 (sebelumnya 1,9 × 3,1 dan 2,25).
- **Model** (`public/assets/buildings/kaaba.glb`, 531 KB; 15.921 / 1.877 / 359 segitiga): `tools/blender/build_tahap1.py` sekarang membaca sudut dari `world.ts` dan memberi tiap dinding bingkainya sendiri (`edge_frame`).
- **Tabrakan** (`render/Kaaba.tsx`): badan cembung dari `kaabaOutline(0,5)`, bukan kotak lagi. **Peta kecil** (`ui/HaramNav.tsx`) menggambar keempat sudut yang sama.
- **Aturan yang tidak diubah**: Hijir Ismail, kerumunan tawaf dan pendamping tetap memakai lebar rata-rata (`KAABA.sizeX` 10,04 dan `sizeZ` 11,86); hitungan tawaf dihitung dari sudut terhadap pusat. Awal tawaf bergeser 0,01°.
- **Teks penjelasan Ka'bah** (`data/haramInfo.ts`) sekarang menyebut keempat panjang dinding.
- **Uji**: `render/kaabaModel.test.ts` bertambah satu uji (panjang sisi, sudut, pusat, garis luar tabrakan, ukuran pintu); `bun test` 802 lulus, 0 gagal; `tsc` bersih; build lulus (inti 4,9 MB, 10 model 6,4 MB).
- **Uji main otomatis**: `latihan` (tawaf 7 putaran dan sa'i 7 lintasan), `mw` dan `tl` selesai (`screen=complete`).
- **Segitiga per layar** (batas 300.000): 59.000 sampai 206.000 di delapan pandangan Ka'bah.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `a44a8ec`: dinding pintu dari depan 85; dari atas 123 (terendah 98); Hajar Aswad setinggi mata 80; pintu dan Multazam 76; Rukun Yamani 85; sisi Hijir Ismail 84; sudut barat dari atas 78; kamera permainan di Mataf 80. Semua di atas target 30.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; berjalan dengan tangan mengelilingi Ka'bah menempel syadzarwan.

## Masjidil Haram: lift dan eskalator menurut sumber, bagian 1 (2026-12-24)

Cabang `claude/haram-lift-eskalator` (di atas cabang langkah 4, yang belum tayang). Permintaan pemilik proyek: letak lift dan eskalator
disesuaikan dengan keadaan di lapangan. Sumber, kutipan dan daftar temuan ada di `docs/ARSITEKTUR-HARAM.md` bagian "Lift dan eskalator".

- **Hasil pencarian sumber**: tidak ada sumber yang memberi koordinat lift; peta hanya memuat satu bangunan bernama eskalator. Yang
  bersumber dan dibangun di bagian ini: dua kelompok eskalator dalam "di kedua sisi pintu utama perluasan" (Wikipedia Arab, dua halaman;
  Kantor Berita Saudi 819824).
- **Eskalator dalam dipindah** dari sisi barat cincin lama (penempatan simulasi) ke kedua sisi Gerbang Raja Fahd: `FAHD_ESC` di
  `config/haram.ts`, lajur, bukaan, pagar dan simpulnya di `config/haramEscalators.ts` (`INNER_ESC`, `INNER_RIDES`, `innerWell`,
  `innerRails`, `innerNav`). Tiap kelompok sepasang lajur 1,5 m, miring 30°, naik 9,80 m dalam 9 detik. Jarak dari gerbang, jumlah lajur
  dan bentuknya **perkiraan**.
- **Lantai atas**: lubang sungguhan 3,9 × 6,04 m di pelat lantai 2 per kelompok (`render/haram/Floor2.tsx`, plafon lantai dasar di
  `Building.tsx`), pagar di tiga sisi. Gambar dan tabrakannya di `render/haram/InnerEscalators.tsx`.
- **Tiang**: 16 tiang lantai dasar dan 16 tiang lantai atas di samping badan eskalator ditiadakan; di tempat eskalator lama tiang kembali teratur.
- **Daftar `RIDES` di `config/mall.ts`** tidak lagi memuat eskalator Makkah; `MAKKAH_RIDES` = 4 lajur eskalator dalam + 8 lajur dua bangunan eskalator.
- **Misi `interior`** (7 langkah, jumlah dan urutannya tetap): masuk lewat Gerbang Raja Fahd (79) → papan arah → eskalator dalam sisi utara →
  lorong tengah lantai atas sampai pagar teras (`INTERIOR.view`) → turun lewat tangga teras → Mataf → mutawwif. Titik mulai `INTERIOR.start`
  sekarang di pelataran barat. Jalan kakinya menjadi sekitar 280 m (sebelumnya sekitar 140 m) karena mengikuti ukuran asli sayap.
- **Graf navigasi**: simpul `esd_selatan_*`, `esd_utara_*`, `fahd_out`, `lt2_lorong`, `lt2_ujung`, `pandang`; simpul `esc_up_0/1` dan `esc_dn_0/1` dihapus
  (`lane_e` dan `teras_b` menggantikan titik lewatnya). Papan arah mendapat baris "Eskalator".
- **NPC**: perjalanan naik-turun eskalator memakai kedua kelompok baru (genap selatan, ganjil utara); kursi roda tetap lewat lift.
- **Teks**: langkah misi `interior` dan titik info eskalator diubah; `docs/TINJAUAN.md` dibuat ulang, statusnya tetap "belum ditinjau pembimbing manasik".
- **Uji**: `config/haramEscalators.test.ts` bertambah enam uji (letak, pasangan lajur, tiang dan fasilitas, bukaan dan pagar, tinggi permukaan,
  graf), `data/interior.test.ts` bertambah tiga (gerbang dan eskalator misi, titik pandang, rute bebas benda padat); `bun test` 811 lulus, 0 gagal;
  `tsc` bersih; build lulus (inti 4,9 MB, 10 model 6,4 MB).
- **Uji main otomatis**: `interior`, `mw` dan `latihan` (tawaf 7 putaran, sa'i 7 lintasan) selesai (`screen=complete`). Percobaan pertama `interior`
  tersangkut di ujung dinding tangga teras; rute turun lalu diluruskan di sumbu tangga.
- **Segitiga per layar** (batas 300.000): 65.000 sampai 246.000 di sembilan pandangan pada Chrome tanpa layar; di laptop 68.000 sampai 275.000, paling banyak 457 draw call (dari dalam gerbang).
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `383fba2`: dari dalam gerbang (depan) 62; dari atas 71; kaki eskalator utara setinggi mata 67; lantai atas dengan dua bukaan 75; lorong tengah lantai atas setinggi mata 49 (terendah 42); titik pandang teras 71; tempat eskalator lama di teras barat 68; kamera permainan di dalam gerbang 47 (terendah 45). Semuanya di atas sasaran 30.
- **Belum dibangun** (alasannya di `docs/ARSITEKTUR-HARAM.md`): Gerbang 3 Bab Ajyad sebagai pintu lantai satu lewat jembatan; Gerbang 16 Al-Arqam
  dan Gerbang 25 Marwah dengan eskalator dan liftnya (perlu lantai atas Mas'a); bangunan eskalator sampai atap (perlu tingkat atap).
- **Tetap penempatan simulasi**: lift sisi barat, tangga teras barat, ramp ruang salat barat (tidak ada sumber letaknya). Tangga dan ramp itu dihapus 2026-12-31.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; naik-turun eskalator baru dengan tangan (baru lewat uji main otomatis).


## Masjidil Haram: Ka'bah mengikuti gambar acuan (2026-12-24)

Cabang `claude/kabah-bentuk-referensi`. Pemilik proyek meminta bentuk Ka'bah mengikuti dua model TurboSquid (1111981 dan 2465189) dan mengirim tangkapan layarnya. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Ka'bah: bentuk mengikuti gambar acuan"; hanya bentuk yang diikuti, tidak ada berkas yang disalin (`docs/LISENSI-ASET.md`).

- **Yang berubah** (semuanya di `tools/blender/build_tahap1.py`, lalu `public/assets/buildings/kaaba.glb`):
  - syadzarwan terputus 2,5 m di bawah pintu dan batu dindingnya terlihat; 41 gelang (11, 14, 16) dengan tali pendek;
  - tirai pintu 3,5 × 6,37 m tergantung di depan pintu, terbelah di tengah bawah; pintu emas terlihat di celahnya;
  - hizam dan bidang di bawahnya menjadi bidang emas kosong: persegi berisi lingkaran, medali berbentuk lampu, panel panjang, dan deret empat medali tegak dekat sudut Hajar Aswad;
  - bukaan kain berbentuk lengkung lancip di sudut Hajar Aswad dan Rukun Yamani;
  - atap: tepi putih berlekuk, pagar dalam, bilik tangga di sudut utara;
  - lentera ketiga di puncak lengkung dinding Hijir Ismail.
- **Yang tidak berubah**: ukuran dinding, pintu, tinggi, Mizab, Maqam Ibrahim, tabrakan, hitungan tawaf, dan langkah misi.
- **Kaligrafi**: tidak ada huruf yang digambar. Hizam, panel, medali, tirai dan plat pintu memakai bahan `kaligrafi` bertanda "perlu aset kaligrafi"; isinya kisi geometris.
- **Model**: 17.789 / 2.125 / 371 segitiga (batas 30.000); berkas 763 KB (sebelumnya 531 KB) karena teksturnya lebih rinci; muatan model 6,6 MB (sebelumnya 6,4 MB), inti tetap 4,9 MB.
- **Uji**: `render/kaabaModel.test.ts` bertambah satu uji (41 gelang, celah di bawah pintu, lebar dan tonjolan tirai, tiga lentera, bidang kaligrafi); `bun test` 812 lulus, 0 gagal; `tsc` bersih; build lulus.
- **Perbedaan sumber yang dicatat**: tirai pintu 6,5 × 3,5 (sumber lama) atau 7,5 × 4 (Wikipedia bahasa Arab). Dipakai 3,5 × 6,37.
- **Mengikuti gambar acuan, belum dicocokkan dengan foto**: jumlah dan ukuran medali, deret medali tegak, bentuk belahan tirai, ukuran bukaan sudut, tepi atap, pagar dan bilik tangga.
- **Uji main otomatis**: `latihan` (tawaf 7 putaran dan sa'i 7 lintasan) dan `mw` selesai (`screen=complete`).
- **Segitiga per layar** (batas 300.000): 62.000 sampai 206.000 di delapan pandangan Ka'bah; paling banyak 311 panggilan gambar.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `baf1e37`: dinding pintu dari depan 71 (terendah 63); dari atas 124; Hajar Aswad setinggi mata 81 (terendah 70); pintu dan Multazam 69 (terendah 68); Rukun Yamani 82; sisi Hijir Ismail 83; sudut barat dari atas 78; kamera permainan di Mataf 80. Dibanding langkah 4, dua pandangan ke dinding pintu turun (85 menjadi 71, 76 menjadi 69); yang lain tetap.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; melihat tirai dan bukaan sudut dari dekat dengan tangan.

## Masjidil Haram: Mas'a lantai satu (2026-12-24)

Cabang `claude/haram-masaa-lantai-atas`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Mas'a lantai satu"; ukuran dan statusnya di `docs/UKURAN.md`.

- **Yang dibangun**: pelat lantai satu 12,75 m di seluruh Mas'a (ruang 8,5 m) dengan bukaan bundar berpagar di atas bukit Safa dan Marwah; bangunan eskalator Gerbang 16 Al-Arqam; bangunan tangga Marwah; pintu lantai satu di dinding timur.
- **Berkas baru**: `config/masaaUpper.ts` (data), `render/haram/MasaaUpper.tsx` (gambar dan tabrakan), `config/masaaUpper.test.ts`. Model `masaa.glb` tidak berubah: tiang, dinding, plafon dan lampu memakai modul lantai dasar yang dipendekkan.
- **Tinggi lantai**: kawasan Haram sekarang punya tiga lantai navigasi (0; 9,80; 12,75). Tinggi yang disimpan, jejak navigasi dan peta memakai `FLOOR_Y` dan `navFloor`, bukan lagi satu angka 9,80.
- **Sa'i**: aturan hitungan tidak berubah. Jalan otomatis di lantai satu berbalik 1,5 m di depan pagar bukaan Safa.
- **Uji**: 8 uji baru; dua uji lama disesuaikan (jumlah eskalator bertambah 2; dua tujuan lantai satu ditandai `noWheel` karena belum ada lift). `bun test` 820 lulus, 0 gagal; `tsc` bersih; build lulus.
- **Uji jalan otomatis**: naik dan turun eskalator Al-Arqam, naik dan turun tangga Marwah, dan sa'i 7 lintasan seluruhnya di lantai satu sampai tahallul. Uji main lama `latihan`, `mw`, `interior`, `sai`: `screen=complete`.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `d9496f2`: depan bangunan Al-Arqam 70; kaki eskalator 71; bordes dan pintu 53 (terendah 52); lantai satu ke arah Safa 78; bukaan Safa dari atas 95; area lampu hijau 70; ujung Marwah 95; tangga Marwah dari luar 62; kamera permainan 70; pembanding lantai dasar di depan Safa 90.
- **Segitiga per layar** (batas 300.000): 59.000 sampai 269.000; paling banyak di luar tangga Marwah (269.414, 545 panggilan gambar), sudah dekat batas.
- **Belum diuji**: HP Android sungguhan; lebar layar 360 px; berjalan dengan tangan; naik ke lantai satu di tengah umrah Mode Belajar. Selama sa'i berjalan eskalator tidak membawa pemain (kunci lama yang berlaku di semua eskalator), jadi pindah lantai di tengah sa'i belum dirancang.

## Masjidil Haram: lift ke lantai satu Mas'a (2026-12-24)

Cabang `claude/haram-masaa-lift`. Dasar: Makkawi 784 menyebut lift di tangga Al-Arqam dan Marwah; letak persis, jumlah dan ukurannya tidak disebut, jadi perkiraan (`docs/UKURAN.md`).

- **Yang dibangun**: satu lift di bangunan eskalator Al-Arqam dan satu di bangunan tangga Marwah, dari lantai dasar ke lantai satu Mas'a. Pagar bordes dibuka di depan pintunya; papan penunjuk lift tiga bahasa di muka masuk.
- **Mesin lift**: `logic/haramLift.ts` sekarang melayani tiga lift (`LIFTS`), masing-masing dengan keadaan sendiri dan kecepatan kabin yang sama. `render/haram/Lift.tsx` dipakai bersama oleh ketiganya.
- **Navigasi**: rute "Tanpa eskalator dan tangga" sekarang sampai ke lantai satu Mas'a. Penanda `noWheel` dihapus karena semua tujuan di peta kembali terjangkau kursi roda.
- **Lantai pemain**: `floorAt` memakai letak dan ketinggian, supaya di tengah perjalanan lift peta tidak menyebut "lantai atas" masjid.
- **Kesalahan yang ditemukan saat uji**: pijakan kabin di lantai satu mendorong pemain keluar saat lift turun. Pijakan itu sekarang hilang selama kabin bergerak, dan sudah ada sejak permainan dibuka supaya pemain yang tersimpan di dalam kabin tidak jatuh (`cabinStands`, dengan uji).
- **Uji**: 4 uji baru; `bun test` 824 lulus, 0 gagal; `tsc` bersih; build lulus.
- **Uji jalan otomatis**: dari muka masuk sampai depan pintu lift, naik lalu ke lantai satu, dan turun lalu keluar, di Al-Arqam dan Marwah; lift barat turun seperti semula. Uji main lama `latihan`, `mw`, `interior`, `sai`: `screen=complete`.
- **Perangkat lambat**: pemain yang sudah terbawa kabin tetap terbawa sampai tiba, juga bila bingkainya jarang (di peramban uji 2 sampai 3 FPS sebelumnya sempat tertinggal).
- **Uji tombol** (peramban otomatis, layar 360 × 740): "Panggil lift" membuka pintu; membuka permainan di dalam kabin lantai satu lalu menekan "Lantai dasar" membawa pemain turun.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `fbddd02`: muka masuk Al-Arqam 68; Lift Al-Arqam di lantai dasar 99; bordes Al-Arqam ke arah pintu 49 (terendah 48); bordes dari atas 87; muka masuk Marwah 61; Lift Marwah di lantai satu 110; tangga Marwah dari luar 58 (terendah 54).
- **Segitiga per layar** (batas 300.000): 43.000 sampai 270.000; terbanyak tetap di luar tangga Marwah (269.784, 580 panggilan gambar).
- **Belum diuji**: HP Android sungguhan; dimainkan dengan tangan; menutup permainan tepat saat kabin bergerak.
- **Belum ada**: jamaah berkursi roda di lift baru. Lift terkunci selama tawaf dan sa'i berlangsung (aturan lama).

## Masjidil Haram langkah 5: Abraj Al-Bait dan hotel sekitar (2026-12-24)

Cabang `claude/haram-abraj-hotel`. Dasar dan sumbernya di `docs/ARSITEKTUR-HARAM.md` bagian "Abraj Al-Bait dan hotel sekitar"; ukuran dan statusnya di `docs/UKURAN.md`.

- **Yang dibangun**: 73 bagian kompleks Abraj Al-Bait dan 169 bangunan sekitar dari tapak dan tinggi OpenStreetMap, menggantikan balok perkiraan. Menara Jam bertingkat sampai 601 m dengan empat muka jam; deret lengkung dan gapura di kaki podium; jendela menyala pada malam hari.
- **Berkas baru**: `tools/data_abraj.py` → `data/abrajOsm.ts` (data), `config/abraj.ts` (pintu, lengkung, tabrakan), `render/abrajGeo.ts` (bentuk), `config/abraj.test.ts`. `render/Abraj.tsx` ditulis ulang; `ABRAJ`, `ABRAJ_TOWERS`, `CLOCK_TOWER` di `config/world.ts` dihapus.
- **Yang pindah**: pintu mal ke (−63,4; 315,9), pintu lobi hotel ke (−98; 319,6), dan titik mulai, pemandu serta rombongan di depan hotel, karena tapak asli podium menutupi letak yang lama. Urutan langkah misi tidak berubah.
- **Simpanan lama**: pemain yang tersimpan di tempat yang sekarang menjadi bangunan dipindah ke pelataran di depan dinding terdekat (`outOfBuildings`, dengan uji).
- **Beban**: sekitar 11.000 segitiga dan delapan geometri gabungan untuk seluruh kompleks dan bangunan sekitar.
- **Uji**: 10 uji baru; `bun test` 834 lulus, 0 gagal; `tsc` bersih; build lulus.
- **Uji jalan otomatis**: ke pintu hotel dan pintu mal; dinding podium, sayap barat dan Abraj as-Safwah menahan pemain; mulai dari simpanan lama di (−140, 311). Uji main `zamzam`, `ziarahmk`, `latihan`, `mw`, `interior`, `sai`, `jelajah`: `screen=complete`.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang), pratinjau commit `9f44ef3`: depan dari pelataran 123; pintu lobi hotel 84 (terendah 74); kamera permainan di depan hotel 60 (terendah 55); dari Mataf siang 86, malam 95; dari atas 79 (terendah 73); pelataran tenggara 181; tangga Marwah dari luar 59 (terendah 58).
- **Segitiga per layar** (batas 300.000): 42.000 sampai 280.000; terbanyak tetap di luar tangga Marwah (280.309, 586 panggilan gambar), naik sekitar 10.500 dari tahap lift karena bangunan sekitar ikut terlihat.
- **Belum diuji**: HP Android sungguhan; dimainkan dengan tangan.
- **Belum ada**: jalan, terowongan, bukit dan kontur tanah di sekitar hotel (semua bangunan berdiri di tanah datar); pintu dan papan nama hotel lain; ukiran dan bidang tulisan Menara Jam.

## Abraj Al-Bait dibuat di Blender (2026-12-24)

Cabang `claude/haram-abraj-hotel`, lanjutan langkah 5. Pemilik proyek meminta bentuknya mengikuti 20 gambar acuan dan dibuat dengan Blender.

- **Yang dibangun**: `abraj.glb` dari `tools/blender/build_abraj.py`: gapura granit dengan lengkung besar, petak kaki podium berlengkung dua warna, sayap barat berkisi dengan kanopi tenda, enam menara dengan tenda atap atau landasan helikopter, jembatan antarmenara, dan Menara Jam lengkap (muka jam, pilar sudut, panel berundak, galeri, paviliun berkubah, permata kaca, bulan sabit).
- **Berkas**: `render/abrajModules.ts` (penataan modul), `render/abrajModel.test.ts` (uji model). `render/abrajGeo.ts` diganti `render/hotelGeo.ts` yang hanya memuat hotel sekitar.
- **Pintu lobi hotel** bergeser 0,55 m ke (−97,45; 319,6) supaya tepat di tengah satu petak.
- **Muatan**: 1,5 MB, dimuat bersama kawasan Haram dan tidak menahan layar pembuka.
- **Segitiga per layar** (diukur di Chrome tanpa kartu grafis): 58.000 sampai 268.000; terbanyak di luar tangga Marwah.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang, 2026-12-25), pratinjau commit `03039d3`: depan dari pelataran 117; pintu lobi hotel 83; kamera permainan di depan hotel 65; dari Mataf siang 84, malam 87; dari atas 70; pelataran tenggara 185; tangga Marwah dari luar 56 (terendah 55).
- **Segitiga di laptop itu**: 46.000 sampai 292.616; terbanyak di luar tangga Marwah (609 panggilan gambar), hampir menyentuh batas 300.000. Sudut itu perlu diringankan sebelum menambah jalan dan bukit.
- **Belum ada dibanding gambar acuan**: teras bertenda bertingkat di antara menara Safa dan Marwah, menara tangga bundar dan jalur kisi tegak di sisi barat podium, jalan landai di depan gapura, medali dan batu kunci di atas lengkung gapura, sulur muka jam yang lebih rapat.
- **Belum diuji**: HP Android sungguhan; dimainkan dengan tangan.

## Ringan di HP dan halaman spesifikasi (2026-12-25)

Cabang `claude/ringan-hp`. Pemilik proyek meminta permainan ringan di HP dan spesifikasi yang disarankan ditampilkan ke pemain.

- **Pemeriksaan perangkat** (`logic/device.ts`): tanpa WebGL 2 muncul layar penjelasan; HP dengan RAM terbaca 2 GB ke bawah atau empat inti ke bawah mulai dari **Sangat ringan** dan mendapat pesan singkat; HP lain mulai dari Rendah. Hanya dibaca di perangkat, tidak dikirim. Batas RAM dan inti adalah perkiraan.
- **Tingkat Sangat ringan** (`lite`): resolusi 0,75, tanpa gambar timbul, batu tanpa urat, tingkat detail lebih awal. Penurunan otomatis sekarang berakhir di sini. Jumlah jamaah tetap 60: dengan 30 sampai 50, susunan "Sepi" kehilangan petugas atau jamaah salat (uji `haramCrowd`).
- **Memori gambar** (`render/hemat.ts`): di Rendah dan Sangat ringan gambar permukaan dan papan nama dipakai setengah ukuran; Ka'bah tetap penuh di Rendah. Ditentukan sekali saat dunia dimuat.
- **Yang tidak perlu tidak digambar** (`render/HematGambar.tsx`): benda yang tampak sangat kecil dan tokoh ber-rangka di luar pandangan. Sebelumnya tujuh tokoh selalu digambar, juga di belakang kamera (77 panggilan gambar).
- **Batas 30 FPS** (`render/Irama.tsx`): bawaan di HP, bisa dimatikan di Pengaturan.
- **Halaman Spesifikasi HP** (`data/spec.ts`, `ui/Spec.tsx`): tabel, saran, tombol berbagi lewat WhatsApp.
- **Beban pada layar Pixel 5** (peniruan di Chrome tanpa kartu grafis; lama → Sangat ringan): Mataf 222 → 125 panggilan gambar, memori gambar 228 → 40 MB; luar tangga Marwah 369 → 221 dan 214 → 36 MB; depan hotel 311 → 183 dan 188 → 33 MB. FPS peramban uji naik 1,5 sampai 2 kali; hanya angka pembanding, bukan FPS HP.
- **FPS** di laptop pemilik proyek (Chrome 159, Intel UHD Graphics 0xA788), pratinjau commit `4f2f5ae`. Peniruan layar HP 412 × 915: Rendah dengan batas 33; tanpa batas Rendah 184 di Mataf dan 171 di luar tangga Marwah; Sangat ringan 185 dan 187. Laptop 1280 × 720 Sedang: Mataf ke Abraj 89; tangga Marwah dari luar 52 (terendah 51; 291.978 segitiga, 575 panggilan gambar), tidak membaik dari tahap sebelumnya (56).
- **Uji**: 12 uji baru; `bun test` 852 lulus, 0 gagal; `tsc` bersih; build lulus. Uji main `zamzam`, `ziarahmk`, `latihan`, `sai`, `interior`, `utuh`: `screen=complete`. Lebar 360 px: tidak ada yang meluber.
- **Belum diuji**: HP Android dan iPhone sungguhan; angka RAM dan tipe HP di halaman spesifikasi masih perkiraan.

## Busana karakter mengikuti gambar acuan (2026-12-25)

Cabang `claude/karakter-ihram-gamis`. Pemilik proyek mengirim 14 gambar acuan dan meminta bentuknya diterapkan, tetap tanpa wajah.

- **Kain ihram**: handuk beranyam keranjang, lipatan memancar dari bahu, rumbai di ujung kain dan tepi lilitan. Idtiba': kain atas panjang sampai paha dengan bahu kanan terbuka. Kedua bahu tertutup: kain terkumpul di leher, ujungnya disampirkan ke punggung kiri, sabuk cokelat di pinggang.
- **Gamis pria**: kerah tegak, belahan berkancing empat, saku dada kiri, sambungan bahu belakang, manset, keliman. Warna baru: abu-abu tua.
- **Kopiah rajut** untuk pria bergamis, berkoko atau berkemeja, bisa dilepas. Tidak pernah tampil saat berihram (`parts.ts`: `wearsKopiah`, ada ujinya). Mutawwif dan sebagian jamaah kota berkopiah.
- **Sabuk ihram** bisa dilepas di lemari pakaian. Hukumnya belum ditinjau pembimbing dan diberi keterangan begitu.
- **Sandal** dua tali dengan alas cokelat dan jari kaki.
- **Caranya**: lipatan, jahitan dan kerut dipanggang ke empat gambar `lipatan_<simpul>.webp` (1024 px, seluruhnya sekitar 300 KB) oleh `bake_folds` di `tools/blender/build_human.py`; anyaman, rajutan, rumbai dan kancing digambar shader (`render/people/fabric.ts`). Jumlah segitiga tetap di bawah 5.000 per tokoh. Kerumunan memakai bentuk baru tanpa gambar lipatan, rumbai dan sabuk.
- **Cacat lama yang ikut diperbaiki**: kulit lengan bawah tersambung ke pinggul sehingga tertarik memanjang saat sujud dan duduk; undakan mendatar di dada dan pinggang gamis.
- **Batasan**: kain mengikuti rangka, bukan simulasi kain, jadi lutut saat duduk masih bersudut; tangan masih sederhana; busana wanita belum diubah.
- **FPS** di laptop pemilik proyek (Chrome, 2026-12-25, tanpa batas 30 kecuali disebut), pratinjau `3b7dc8b`, dibandingkan dengan versi tayang `82c433c` yang diukur di hari yang sama: tiruan layar HP Rendah berbatas 30 di Mataf 34 (lama 33); HP Rendah di Mataf 216 (203), di luar tangga Marwah 159 (148); HP Sangat ringan 223 (216) dan 216 (202); laptop Sedang di Mataf 87 (74), di luar tangga Marwah 54 (47). Ukuran pertama versi baru lebih rendah (142 di Mataf HP Rendah; 41 dengan titik terendah 22 di luar tangga Marwah) dan tidak terulang, jadi angka antarukuran di laptop ini berayun.
- **Belum diuji**: HP sungguhan.

### Penghalusan karakter (2026-12-25)

Cabang `claude/karakter-haluskan`, atas permintaan pemilik proyek ("haluskan dulu").

- Punggung kain ihram dua bahu: lipatan melengkung menggantung dari bahu ke bahu; ujung kain dipotong serong, bukan kotak.
- Idtiba': kain jatuh lurus dari dada ke pinggul (`fall`), tidak lagi menyempit lalu menggembung di pinggang.
- Sabuk: gesper logam; di punggung dibuat lebih pendek supaya tidak menembus kain.
- Lengan: otot lengan atas dan bawah, bahu lebih bulat, kerut siku gamis lebih lunak. Badan pemain dibangun dua potong (`body_up`, `body_low`) yang disambung di pinggang; bagian bawah selalu tertutup kain, jadi segitiganya dipindah ke bahu dan lengan. Jumlah segitiga badan tetap 1.940.
- Tali kartu di tengkuk masuk ke balik kain.
- **Belum selesai saat itu** (diselesaikan di bagian berikutnya): abaya masih menembus hijab panjang saat berdiri, rukuk dan sujud. Mengubah bobot tulang sudah dicoba tiga cara dan tidak menolong, jadi dikembalikan; bentuk hijab panjang perlu dibuat ulang. Gambar tangan dan lutut saat duduk juga belum diubah.
- **Belum diuji**: HP sungguhan.

## Hijab dan abaya (2026-12-25)

Cabang `claude/hijab-abaya`, atas permintaan pemilik proyek.

- **Penyebab tembus**: hijab dan abaya punya bobot tulang sendiri-sendiri, jadi kedua lapisan bertabrakan saat badan menekuk.
- **Perbaikan** (`weights_over`, `inner` di `tools/blender/build_human.py`): bobot tiap titik hijab diambil dari kain abaya atau lengan tepat di bawahnya, dan hijab selalu berjarak 1,9 sampai 3,9 cm dari abaya (`GAP`). Berlaku untuk keenam model hijab, tokoh pemain dan kerumunan.
- **Khimar panjang**: sisinya naik sampai siku supaya lengan keluar dari bawahnya; depan dan belakang tetap panjang.
- **Kartu jamaah wanita**: tali di balik hijab (`idcard_f`); pada hijab panjang dan sepinggang kartunya tertutup kain.
- **Abaya**: lipatan, kerut lengan dan jahitan keliman dipanggang ke `lipatan_robe_f.webp`. Kain berlipat dan kain polos sekarang memakai kunci shader berbeda (ada ujinya).
- **Batasan**: ujung bahu lengan abaya masih terlihat di belakang bahu saat rukuk dan sujud; lutut saat duduk bersudut; hijab belum punya gambar lipatan sendiri.
- **Belum diuji**: HP sungguhan. FPS belum diukur ulang untuk versi ini.
- **Rujukan gerakan salat (belum dipakai)**: pemilik proyek mengirim "MUSLIM PRAYER ISLAM SALAH" karya sameka, https://sketchfab.com/3d-models/muslim-prayer-islam-salah-eb0f80a7278243b4988b159fc957bbd5, CC BY 4.0: salat dua rakaat, 37,8 detik. Hanya gerakannya yang mungkin dipakai (dengan kredit), bukan tokohnya karena berwajah. Berkasnya tidak disimpan di repo. Urutan gerakannya perlu ditinjau pembimbing.

## Tangan saat sujud (2026-12-25)

Cabang `claude/hijab-abaya`, atas permintaan pemilik proyek.

- **Penyebab**: rangka belum punya pergelangan, jadi tangan berdiri di ujung jari dan yang menempel di lantai ubun-ubun.
- **Karakter utama**: tulang baru `palm` dan `jari`; klip Sujud disusun ulang (`sujud`, `palm_flat`): telapak rata, jari lurus ke depan, siku terangkat, dahi menempel. Diukur dari titik model: jari 0 sampai 3,2 cm, dahi 0,4 cm dari lantai; pangkal telapak masuk lantai 1,1 cm (tidak terlihat).
- **Kerumunan**: sudut siku, pergelangan, dan leher di `SUJUD_ARM` (`src/game/data/haramPrayer.ts`), dihitung dari letak sendi; ujinya di `crowdModel.test.ts`.
- **Hijab**: diberi ruang untuk telinga (tadinya setitik kulit tembus).
- **Ukuran**: jalur gerak yang tidak pernah berubah dibuang dari model.
- **Batasan**: kaki masih tegak pada ujung sandal, jari kaki belum menekuk; ujung kain ihram di lengan kiri masih meruncing; jari orang di kerumunan tidak diluruskan. Sikap pria dan wanita masih sama.
- **Status fikih**: sikap sujud ini belum ditinjau pembimbing.
- **Belum diuji**: HP sungguhan. FPS belum diukur ulang.

## Perlengkapan ruang salat (2026-12-25)

- **Isi**: 550 kipas plafon yang berputar, 358 rak mushaf di badan tiang, 12 kereta wadah air Zamzam, dan 10 deret pagar kuningan (30 panel) di ruang salat lantai dasar. Bendanya mengikuti foto haram-01 dan haram-05 (`referensi/interior/SUMBER.md`, foto 2010 dan 2011). **Letak dan jumlahnya penataan simulasi**; keadaan sekarang di masjid belum diperiksa.
- **Cara dibuat**: `tools/blender/build_perlengkapan_haram.py` → `perlengkapan_haram.glb` (101 KB, tiga tingkat detail), terpisah dari `interior_haram.glb` supaya bisa dibuat ulang tanpa Rhino dan tidak menahan interior. Penataan di `data/haramPerlengkapan.ts`, gambar di `render/haram/Perlengkapan.tsx`.
- **Kipas** diputar di shader (satu nilai untuk semua kipas), diam pada kualitas Sangat ringan.
- **Tabrakan**: kereta dan pagar benda padat untuk pemain dan masuk uji jalur NPC (`haramObstacles.ts`). Rak berada di dalam jarak bebas tiang. Rak ini hiasan; rak yang bisa dibuka tetap yang ada di `haramFacilities.ts`.
- **Punggung mushaf** hanya warna dan garis, tanpa tulisan.
- **Uji**: `bun test`, uji jalan otomatis `interior` dan `umrah` selesai. **FPS di laptop dan HP belum diuji** dengan perlengkapan ini.
- **Belum**: perlengkapan lantai atas, kipas dinding, lampu gantung besar bergaya foto, karpet merah per saf.

## Lampu gantung cincin (2026-12-25)

- **Isi**: lampu gantung besar bergaya foto haram-03 dan haram-11: cincin kaca es berjari-jari 1,5 m dengan delapan sambungan perunggu, drum tengah, enam belas lentera berdasar kaca patri hijau, dan mahkota lentera di batangnya. 31 buah di lorong lantai dasar (menggantikan `ih_lampu`) dan 106 buah di lantai atas bangunan lama (menggantikan cincin sederhana, dibesarkan 1,3 kali).
- **Cara dibuat**: `pl_lampu` di `tools/blender/build_perlengkapan_haram.py`, 3.176 / 1.242 / 580 segitiga. Berkas `perlengkapan_haram.glb` menjadi 254 KB. Dibuat langsung di Blender karena seluruh bentuknya benda putar; tidak menunggu Rhino. `ih_lampu` masih ada di `interior_haram.glb` tetapi tidak dipasang, dibuang saat interior dibuat ulang.
- **Cahaya**: hanya kacanya yang berpendar (lebih terang malam hari). Lampu tidak menerangi benda di sekitarnya secara langsung; cahaya ruangan tetap dari hasil bake.
- **Letak dan jumlahnya penataan simulasi**. Pola kaca patri buatan sendiri, tanpa tulisan.
- **Belum**: FPS di laptop dan HP belum diuji; lentera kecil di antara tiang masih bentuk lama.

## Karpet per saf (2026-12-25)

- **Isi**: 206 lembar karpet lepas 4 × 1,2 m dan 3 × 1,2 m, satu deret per saf di tiga area salat, dengan lantai marmer terlihat di antaranya seperti foto haram-05. Di dekat tiang lembarnya digeser, dipendekkan, atau dilewati.
- **Warna hijau, dipilih pemilik proyek (2026-12-25)** setelah membandingkan merah dan hijau. Sumber menyebut karpet Masjidil Haram merah pada 1402–1434 H dan **hijau sejak 1434 H** (`docs/UKURAN.md` [39][40][64]), jadi merah di foto 2010 dan 2011 adalah keadaan lama. Mengganti warnanya: `WARNA_KARPET` di `data/haramKarpet.ts` dan di `tools/blender/build_perlengkapan_haram.py`, lalu jalankan skripnya dan kompres; kedua motif sudah digambar.
- **Cara dibuat**: gambar permadani dan lembarannya di `build_perlengkapan_haram.py` (motif buatan sendiri, tanpa tulisan); berkas `perlengkapan_haram.glb` menjadi 352 KB. `render/haram/PrayerZones.tsx` menggambarnya dengan dua draw call.
- **Jamaah** hanya memakai tempat salat yang berkarpet. Teks keterangan area salat tidak lagi menyebut warna atau garis saf; statusnya tetap belum ditinjau.
- **Lantai atas** masih karpet menyeluruh, warnanya ikut hijau.
- **Belum**: FPS di laptop dan HP belum diuji; bahan `karpet` lama di `interior_haram.glb` tidak dipakai lagi dan dibuang saat interior dibuat ulang.

## Gerakan shalat dan sujud (2026-12-25)

Cabang `claude/gerak-sujud`, atas permintaan pemilik proyek ("kembangkan orang sujudnya", "gunakan Blender, Rhino dengan NURBS", "siku ke arah belakang ketika sujud").

- **Gerakan pemain**: klip `Salat` dua rakaat (37,7 detik) menggantikan empat klip lama. Iramanya dari karya sameka (CC BY 4.0, `docs/LISENSI-ASET.md`); kreditnya juga tampil di halaman awal. Daftar gerakan: `src/game/data/salat.ts`. Langkah shalat di Masjid Quba sekarang selama klipnya, tadinya 9 detik.
- **Siku saat sujud ke belakang**, ke arah lutut; telapak di bawah bahu, rata, jari ke depan; dahi menempel; jari kaki menekuk di lantai. Diukur dari model jadi: arah siku pemain 0,89 ke belakang, 0,30 ke luar, 0,34 ke atas; kerumunan 0,94 ke belakang. Ada ujinya untuk keduanya.
- **NURBS**: lengan, tangan dan telapak kaki adalah permukaan NURBS dari Rhino 9 (`tools/rhino/tangan_kaki.py`, ukuran di `tangan_kaki.json`), dipasang ke tokoh oleh `tools/blender/build_human.py`. Tulang bantu `siku_L/R` menjaga siku yang terlipat supaya tidak mengempis.
- **Kerumunan** (`src/game/data/haramPrayer.ts`): letak pinggul dihitung dari panjang tungkai, jadi lutut, telapak dan jari kaki tetap di tempatnya selama turun dan bangun.
- **Kain**: lapisan dalam digambar 5 cm lebih dalam (`sink` di `render/people/fabric.ts`), jadi bahu dan lengan abaya tidak lagi menembus hijab, dan pinggul tidak menembus ihram. Garis gelap di punggung abaya saat sujud hilang: relief serat kain sekarang memakai luas segitiga yang sebenarnya.
- **Barang**: alas kaki dan semua tas pemain diletakkan selama shalat; tongkat jamaah lansia tidak digambar saat duduk dan sujud.
- **Tinggi lantai**: orang di Masjid Quba (`qubaFloor`) dan jamaah duduk di Masjid Nabawi (`CARPET_Y`) digambar di atas karpet; tadinya tenggelam 5 sampai 13 cm.
- **Tampilan saat shalat**: keterangan "ilustrasi" pindah ke bawah supaya tidak menutupi tokoh, penanda tujuan disembunyikan, dan jeda menahan gerakan di tempatnya.
- **Ukuran**: `minifig.glb` 657 KB, `minifig_crowd.glb` 355 KB. Orang terberat sekitar 4.990 segitiga (batas 5.000).
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang, server pengembangan): saf Masjidil Haram saat sujud 76 (terendah 75); shalat di Masjid Quba 70 (terendah 70).
- **Untuk ditinjau pembimbing** (belum ditinjau; dijelaskan apa adanya, bukan tuntunan): lengan turun dulu sebelum rukuk; tangan diangkat saat bangkit; tangan dan lutut mendarat bersamaan; saat sujud siku terangkat dan sedikit ke luar; duduk di antara dua sujud dan duduk akhir berbeda sikap; salam ke kanan lalu ke kiri. Sikap pria dan wanita sama. Isyarat telunjuk belum ada karena jari bergerak bersama.
- **Batasan**: ujung abaya dan izar saat sujud masih kaku bila dilihat dekat; ada lipatan gelap kecil di pinggul gamis dan siku dalam; jari kaki kerumunan turun sampai 6 mm saat berpindah dari sujud ke duduk; jamaah kerumunan masih membawa tas saat shalat; pejalan di pelataran Quba kakinya masih masuk lantai 7 sampai 8 cm.
- **Belum diuji**: HP sungguhan; pemindaian keamanan HawkScan (belum ada kunci API).

## Shalat menghadap Ka'bah di petak karpet (2026-12-25)

Cabang `claude/gerak-sujud`, atas permintaan pemilik proyek ("menghadap ke arah Ka'bah sebagai pusat, shalat di atas karpetnya, karpetnya juga mengikuti arah kiblat").

- **Masjidil Haram, lantai dasar**: saf dan karpetnya sudah melingkar; titik berdiri dimundurkan 45 cm (`STAND_BACK`), jadi badan dari tumit sampai kepala berada di petaknya sendiri. Tadinya dahi saf terdepan jatuh di marmer. Sesudah digabung dengan karpet lepas per saf (1,2 m), tumit, telapak dan dahi tetap di karpet; hanya puncak kepala, yang terangkat, lewat 5 cm. Tempat di ujung lembar yang tidak cukup untuk seluruh badan dilewati (`bodyOnCarpet`).
- **Masjidil Haram, lantai 2**: petak karpet melingkar dengan Ka'bah sebagai pusat, dihitung di shader (`ringCarpet` di `render/haram/Floor2.tsx`), warnanya dari `KARPET.polos`. Ini menggantikan karpet menyeluruh di bagian "Karpet per saf".
- **Quba, Nabawi, Raudhah, Bir Ali**: `carpetTexture` sekarang petak satu orang (0,75 × 1,4 m) dengan relung dan garis saf ke kiblat (selatan). Pemain di Quba bergeser halus ke petaknya saat shalat; jamaah duduk di Nabawi ditempatkan di petaknya (`matSpot`).
- **Barisan uji** (`?barisan=1`): yang shalat menghadap Ka'bah.
- **Jamaah duduk di Quba**: tadinya kerucut sederhana, sekarang tokoh orang yang duduk di petaknya menghadap kiblat (`qubaSitters`, `Seated`).
- **Beban gambar** di laptop pemilik proyek (Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang, server pengembangan), lama menggambar satu frame: lantai 2 dengan karpet melingkar 18 sampai 19 ms, dengan karpet polos 21 sampai 22 ms; Masjid Quba sekitar 20 ms.
- **Batasan**: ukuran dan motif petak adalah rancangan permainan; di tepi karpet dan di sekitar tiang ada petak yang terpotong; di Muzdalifah orang duduk beristirahat di tikar, tidak shalat, jadi arahnya tidak diubah.
- **FPS** di laptop dan pengaturan yang sama, sesudah digabung dengan `main`: lantai 2 Masjidil Haram 81 (terendah 78), saf lantai dasar saat sujud 70 (terendah 70), Masjid Quba 81 (terendah 81). Diukur dengan panel browser terlihat di layar; saat panelnya tidak dilihat, angkanya pernah hanya 6 sampai 8 dan tidak dipakai.
- **Uji otomatis** `?autopilot=quba` berakhir `screen=complete step=8`.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API).

## Area shalat pria dan wanita dipisah, gamis wanita saat sujud (2026-12-26)

Cabang `claude/gerak-sujud`, atas permintaan pemilik proyek ("cek lagi gerakan shalatnya, lalu pisahkan tempat shalat laki-laki dengan yang perempuan", "gunakan NURBS Rhino, Grasshopper dan Blender").

- **Gerakan shalat diperiksa ulang** dari samping pada 16 saat, untuk pemain pria dan wanita. Urutan dan arah siku benar. Satu cacat ditemukan dan dibetulkan: ujung gamis wanita berdiri seperti kotak terbuka di belakang kaki saat turun, sujud dan bangkit. Sekarang ada tulang `ujung_L/R` yang hanya berbobot di gamis wanita, jadi busana lain tidak berubah.
- **Sekat kayu berkisi** `nb_sekat`: 38 permukaan NURBS dari Rhino lewat Grasshopper (modul `sekat`), dirakit di Blender; 2.256 / 816 / 72 segitiga. 2,4 × 1,65 m, puncak 1,9 m. Di balik kisinya ada kain, jadi tidak tembus pandang.
- **Masjid Quba**: pria di ruang shalat selatan; wanita di ruang utara yang dikelilingi sekat dan terbagi dua oleh lorong dari pintu utara ke halaman, menurut sumber di `docs/UKURAN.md`. Pemain wanita shalat di area wanita (rutenya di varian `female` langkah misi); pembimbing menunggu di halaman (`guideSpot`).
- **Masjid Nabawi**: pria di ruang depan; wanita di dua area bersekat di barat laut dan timur laut, di balik pintu-pintu wanita. Batas areanya penataan simulasi.
- **Masjidil Haram** sudah terpisah sebelumnya (`prayerScreens`) dan tidak diubah.
- **Uji**: `src/game/data/areaShalat.test.ts`; `?autopilot=quba&gender=wanita` berakhir `screen=complete step=8` (sebelum lorong utara ditambahkan; rute sesudahnya diperiksa uji unit).
- **Batasan**: tangan wanita saat rukuk hampir tertutup kain gamis; jamaah duduk belum bergerak shalat di Quba dan Nabawi; sekat Masjidil Haram masih model lama.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Gerakan shalat dan pengaturan area belum ditinjau pembimbing.

## Interior Masjid Quba (2026-12-26)

Cabang `claude/interior-quba`, atas permintaan pemilik proyek ("sekarang interiornya, cari data sedetail mungkin dan build dengan NURBS Rhino, yang rumit Grasshopper dan Blender juga").

- **Sumber**: tapak dari OpenStreetMap; kisi tiang dan tinggi dibaca dari gambar denah dan tampak berlisensi terbuka; bahan dan warna dari sumber tertulis dan foto. Tabel, tautan, perbedaan antar sumber dan semua yang masih perkiraan ada di `docs/UKURAN.md`.
- **Bentuk**: 17 modul, 184 permukaan NURBS dari Rhino 9 lewat Grasshopper 1 (`tools/rhino/interior.py`): tiang granit, lengkung, kubah berpendentif, kubah luar, mihrab, mimbar, lampu tiga cincin, mahkota tembok, tenda halaman. Blender (`build_quba.py`) menambah jendela, lemari mushaf dan bidang kaligrafi, lalu menghitung cahaya di susunan masjid yang utuh.
- **Permainan**: `quba.glb` 1,2 MB, 22 modul bertingkat tiga (paling berat 13.760 segitiga), diambil hanya saat pemain mendekati Masjid Quba. Tiang, dinding, tabrakan, tes dan bake memakai satu daftar (`src/game/config/quba.ts`, `render/madinah/qubaModules.ts`). Bangunan lama 100 × 100 m menjadi 53 × 93 m, jadi gerbang, rute, papan, rak dan menara ikut pindah.
- **Kaligrafi**: tujuh bidang kosong bertanda "perlu aset kaligrafi".
- **Cacat yang ditemukan saat memeriksa**: pemain wanita tersangkut tiang di pintu sekat, karena penunjuk arah memotong sudut di tiap titik rute. Rute diberi titik di ambang pintu, dan tes baru menjalankan pejalan lewat `stepMission` sampai misi selesai.
- **Uji**: `qubaModel.test.ts`; `?autopilot=quba` berakhir `screen=complete step=8` untuk pemain pria dan wanita. Autopilot memakai jenis kelamin yang tersimpan, bukan parameter `gender=`; setel dulu lewat `?spawn=…&gender=pria`.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, 1280 × 720, kualitas sedang, server pengembangan): ruang shalat malam 60 (terendah 57), halaman siang 58 (terendah 57). Segitiga per layar 200 sampai 337 ribu; dari halaman sedikit di atas batas awal 300 ribu di `docs/ASET.md`.
- **Batasan**: jumlah kubah kecil 48, sedangkan sumber menyebut 56 atau 54 kubah seluruhnya; atap datar di utara, susunan pola lantai, profil lengkung, ukuran lampu dan perabot adalah perkiraan; tempat wudhu dan lantai wanita di atas tidak digambarkan.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Pengaturan area shalat belum ditinjau pembimbing.

## Interior Masjid Nabawi (2026-12-26)

Cabang `claude/interior-nabawi`, lanjutan interior Masjid Quba dengan cara yang sama. Disetujui pemilik proyek 2026-12-26.

- **Bentuk**: 20 modul, 505 permukaan NURBS (`tools/rhino/interior.py` jenis 16 sampai 28, ditambah lengkung dan kubah jenis 8 dan 9). `build_nabawi_dalam.py` menyusun masjid dari daftar letak yang sama dengan permainan, lalu menghitung cahaya ke warna titik.
- **Permainan**: `nabawi_dalam.glb` 1,7 MB, diambil hanya saat pemain mendekati masjid; `nabawi.glb` turun dari 1,35 menjadi 1,2 MB. Mimbar, mukabbariyah dan Dakkat al-Aghawat punya tabrakan.
- **Kaligrafi**: bidang di pagar, mihrab, mimbar dan dinding kiblat kosong bertanda "perlu aset kaligrafi".
- **Cacat yang ditemukan saat memeriksa**: tes pejalan baru menemukan rute lama menyerempet tiang Utsmani di tiga belokan (izin, Raudhah, Muwajahah). Titik rutenya digeser paling banyak 1,5 m; tes garis lurus yang lama dan tes pejalan sekarang lulus bersama.
- **Uji**: `nabawiDalam.test.ts`, `nabawiPlan.test.ts`; `?autopilot=nabawi` berakhir `screen=complete step=13` untuk pria dan wanita. Layar 360 px tidak bergeser ke samping.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, siang, server pengembangan): 50 sampai 68 di enam titik; Raudhah 50, sisi kiblat pagar 57, perluasan 57 dan 68. Segitiga per layar 184 sampai 308 ribu; dua titik sedikit di atas batas awal 300 ribu di `docs/ASET.md`.
- **FPS diukur ulang** pada hari yang sama di titik yang sama: siang 31 sampai 42, malam 32 sampai 40. Malam tidak lebih berat daripada siang; selisih dengan ukuran pertama berasal dari keadaan laptop (penyebabnya belum dicari), jadi jarak ke target 30 bisa tipis.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Letak dan nama benda belum ditinjau pembimbing.

## Siang dan malam menurut tempat pemain (2026-12-26)

Cabang `claude/suasana-setempat`, atas permintaan pemilik proyek (siang atau malamnya mengikuti lokasi orang yang bermain).

- **Diganti** pada hari yang sama: suasana kini mengikuti jam Arab Saudi (lihat bagian terakhir).
- **Aturan**: `logic/suasana.ts` memilih satu dari tujuh suasana dari jam perangkat pemain; jam HP mengikuti tempat pemain berada. GPS tidak dibaca dan tidak ada izin yang diminta. Suasana diperiksa tiap menit selama bermain.
- **Pilihan pemain**: menu Jeda punya "Ikuti waktu saya" (menyala sejak awal). Memilih waktu sendiri, atau beristirahat di kasur, mematikannya sampai permainan baru dimulai.
- **Pengecualian**: latihan haji mengikuti waktu manasik (Arafah siang, Muzdalifah malam), dan bab "Hari pertama" tetap pagi karena pembimbingnya berkata "pagi ini".
- **Uji**: `suasana.test.ts`; dimainkan lewat menu dengan zona waktu Jakarta (05.30, Subuh), Jayapura (07.31, Pagi), Riyadh (01.31, Larut malam) dan New York (17.32, Magrib), layar 360 px.
- **Batasan**: batas jamnya tetap dan cocok untuk siang sekitar 12 jam seperti di Indonesia; di negara dengan siang sangat panjang atau pendek bisa meleset. Ini perkiraan suasana, **bukan jadwal shalat**. Cuaca tidak ikut.

- **Disetujui dan digabung** ke `main` 2026-12-26 lewat pull request #1. Pemilik proyek melaporkan permainan lancar di HP sungguhan (tipe HP dan FPS-nya belum dicatat).

## Interior Masjidil Haram diperbarui (2026-12-26)

Cabang `claude/interior-haram-nurbs`, atas permintaan pemilik proyek (lanjutan interior Quba dan Nabawi dengan cara yang sama).

- **Sumber**: ukuran tiang (bulat 0,81 m, persegi 0,93 m, umpak, tinggi 4,30 dan 4,70 m) dari koran Al-Jazirah 2008; kisi hawa dingin dan peralihan kubah bermuqarnas dari Archnet; bentuk, bahan dan warna dari foto berlisensi bebas di `referensi/interior/`. Angka yang masih perkiraan ditandai di `docs/UKURAN.md`.
- **Bentuk**: 21 modul, 531 permukaan NURBS (`tools/rhino/interior.py`; jenis 29 sampai 38 baru, kapital, plafon, lengkungan dan kubah ditulis ulang), lewat Grasshopper 1 di Rhino 9. Blender merakit dan menghitung cahaya ke warna titik; untuk Mas'a ini baru pertama kali.
- **Ruang salat**: 947 tiang bulat krem berkisi hawa dingin dan 531 tiang persegi marmer kelabu, kapital persegi putih, spandrel sulur putih dengan medali emas kosong, plafon bercelah lampu, lantai papan catur, dan kubah bermuqarnas dengan 32 jendela.
- **Mas'a**: 75 petak dinding dengan jendela lancip berkisi (terang siang, gelap malam), 91 pilar bertatah, plafon berkaset, 136 lampu gantung tiap lantai, rangka lampu hijau memanjang, batu Safa dan Marwah, gelang di atas Safa, dan dinding berpintu di belakang Marwah.
- **Kaligrafi**: medali dan pita di gelang Safa kosong; pita itu bertanda "perlu aset kaligrafi".
- **Ukuran berkas**: `interior_haram.glb` 0,63 MB, `masaa.glb` 1,0 MB (sebelumnya 0,41), `masjid.glb` 1,0 MB; semuanya dimuat per zona. Muka batu yang terkubur dibuang dengan uji sinar, dan `compress_minifig.mjs --ringkas` menyimpan normal 10 bit dan warna titik 8 bit.
- **Rute dan tabrakan** tidak berubah: tiang, bukit dan dinding berada di kotak tabrakan yang lama.
- **Cacat yang ditemukan saat memeriksa gambar**: pintu samping Marwah polos di sisi cermin, tulisan penanda terbalik di separuh gelang Safa, dan gambar kisi meluber ke pita di atlas. Ketiganya dibetulkan di skrip Blender.
- **Uji**: `haramInterior.test.ts`, `interiorModel.test.ts`, `masjidModel.test.ts`, `masaaModel.test.ts`; misi `?autopilot=interior`, `sai` (7 lintasan) dan `umrah` (7 putaran dan 7 lintasan) berakhir `screen=complete`. Layar 360 px tidak bergeser ke samping.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, siang), build produksi baru dibanding situs yang tayang, dua putaran: ruang salat selatan 61 dan 54 (lama 63 dan 52), sayap Raja Fahd 50 dan 37 (lama 55 dan 43), lantai atasnya 45 dan 39 (lama 57 dan 45), Safa 89 dan 90 (lama 86 dan 96), lampu hijau 76 dan 74 (lama 70 dan 80), Marwah 50 dan 56 (lama 59 dan 57). Lantai atas sayap Raja Fahd paling dekat ke batas 30. Segitiga per layar paling banyak 275 ribu.
- **Batasan**: denah tiang bulat dan persegi, motif cangkang kubah, serta ukuran jendela, gelang Safa dan dinding Marwah adalah perkiraan atau penataan simulasi. Lengkungan serambi Mataf masih model lama bergaris merah putih. Bukit masih datar di depan, tanpa tanjakan.
- **Belum diuji**: HP sungguhan untuk versi ini; HawkScan (belum ada kunci API). Letak dan nama benda belum ditinjau pembimbing.

## Perbaikan hasil audit (2026-12-26)

Cabang `claude/perbaiki-audit`, temuan 1 sampai 7 dari audit seluruh repo.

- **Simpanan rusak** tidak lagi mengunci permainan: `safeSave` di `store.ts` menyaring isi setiap kali dimuat. Kesalahan lain menampilkan `app/error.tsx` dengan tombol buka lagi dan mulai baru.
- **Tautan alat uji** memakai simpanan `umrah-hajj-sim-uji` (`config/alatUji.ts`), jadi progres dan jurnal pemain tidak tertimpa. Kunci alat uji baru wajib didaftarkan di sana; tesnya memeriksa.
- **Tawaf** selesai tepat di garis Hajar Aswad sesudah "Lanjutkan" atau sesudah keluar-masuk pelataran. Bagian yang ditempuh di luar pelataran ikut dihitung menurut sudutnya: **perlu ditinjau pembimbing**.
- **Sa'i**: keluar dari Mas'a berarti titik tengah lintasan harus dilewati lagi.
- **Lainnya**: tombol E dan Enter tidak menembus buku doa atau percakapan; emoji di batas potongan tidak menjatuhkan layar Lapor masalah; `bun run build` menjalankan tes lebih dulu.
- **Uji**: tiap tes baru dipastikan gagal pada kode lama; `?autopilot=umrah`, `sai` dan `latihan` berakhir `screen=complete`.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API); `tools/browser-test/run.sh` sesudah `capture.html` diubah.

## Ka'bah, pelataran, serambi Utsmani, dan waktu Arab Saudi (2026-12-26)

Cabang `claude/kaabah-mataf`, atas permintaan pemilik proyek. Kemiripan "99,99 persen" tidak bisa diukur; yang dilakukan adalah membandingkan gambar permainan dengan foto berlisensi bebas dari sudut yang sama, dan mencatat yang cocok dan yang belum.

- **Lantai**: garis saf melingkar di pelataran (jarak 1,24 m, `config/saf.ts`), dan garis saf yang sama di lantai ruang salat, atap, perluasan dan lantai atas Mas'a. Polanya dihitung di shader (`stoneStyle.ts`), jadi tidak menambah berkas atau segitiga.
- **Ka'bah**: kain bertenun, sabuk, medali, tirai pintu 3,2 m, lentera dan Maqam Ibrahim (`tools/blender/build_tahap1.py`, `kiswah.py`; modul Rhino `ka_*`).
- **Kaligrafi**: 54 teks di `tools/kaligrafi/teks.json`, semuanya berstatus "belum diperiksa". Tampilan biasa tetap bidang kosong; tulisannya dilihat lewat `?kaligrafi=1`. Sesudah diperiksa, ubah `KALIGRAFI_DIPERIKSA` di `config/kaligrafi.ts`. Yang **perlu dipastikan**: isi medali, urutan kotak Al-Fatihah di tirai, dan panel panjang di dinding pintu (dibiarkan motif sulur karena tidak ada sumbernya). Susunan hurufnya bukan Tsuluts jali bertumpuk seperti aslinya.
- **Serambi Utsmani**: lengkung batu pasir, tiang marmer, pilar bergaris hitam tiap tiga lengkung, batang pengikat dan kubah putih rendah; NURBS dari Rhino dan Grasshopper (modul `ut_*`, jenis 42 sampai 45), dirakit di Blender. Lorong jalan kaki tetap bebas minimal 2,2 m di kiri dan kanan garisnya.
- **Waktu**: suasana mengikuti jam Arab Saudi (UTC+3), menggantikan jam perangkat. Letak matahari Makkah dihitung di perangkat tanpa internet (`logic/matahari.ts`); cahaya, warna langit dan arah bayangan berganti perlahan tiap dua menit (`config/langit.ts`). Dunia Madinah memakai matahari Makkah. Memilih waktu sendiri tetap bisa; latihan haji dan "Hari pertama" tetap memakai waktu ceritanya. Ini perkiraan suasana, **bukan jadwal shalat**. Alat uji: `?spawn=20,20&jam=17.45`.
- **Uji**: 927 tes lulus, build produksi lulus. Hitungan matahari dicocokkan dengan rashdul kiblat (28 Mei 12.18 dan 16 Juli 12.27, matahari di atas 89,6°). `?autopilot=umrah`, `sai` dan `latihan` berakhir `screen=complete`.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, build produksi): pelataran siang 71 dan malam 74, di bawah serambi 64. Segitiga per layar 182 sampai 211 ribu.
- **Batasan**: serambi asli lebih dalam dan tiangnya lebih banyak baris; papan prasasti putih di dindingnya belum dibuat; muka jam Menara Jam tetap 10.10.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Letak, bacaan dan nama benda belum ditinjau pembimbing.
- **Disetujui** pemilik proyek 2026-12-26: Ka'bah, lantai, serambi dan waktu Arab Saudi. Kaligrafi **belum** termasuk: teksnya masih menunggu diperiksa, jadi saklarnya tetap mati.
- **Teks kaligrafi diperbaiki** 2026-12-26 atas permintaan pemilik proyek (`tools/kaligrafi/topeng.ts` ditulis ulang): harakat tidak lagi bersentuhan antarbaris, huruf tidak dimampatkan, dan tulisan melingkar memakai kata utuh yang diputar. Susunan zigzag bertumpuk seperti Tsuluts jali sempat dicoba lalu dibatalkan karena urutan ayatnya bisa salah dibaca. Status tetap **belum diperiksa**.

## Lift, tangga dan eskalator Masjidil Haram (2026-12-26)

Cabang `claude/lift-tangga`, atas permintaan pemilik proyek: letaknya dipetakan dulu, lalu bentuknya dibuat dengan NURBS.

- **Peta**: `docs/PETA-LIFT-TANGGA.md` dan `docs/peta/lift-tangga.svg`, digambar dari titik OpenStreetMap dan tata letak permainan (`bun tools/peta/lift_tangga.ts`). Selisih letak, keyakinan, dan yang belum dibangun ada di sana.
- **Gerbang Raja Fahd**: dua tangga berbordes baru (`FAHD_STAIR` di `config/haramStairs.ts`) dan satu lift baru (`FAHD_LIFT` di `config/fahd.ts`, letaknya perkiraan); eskalator dalam dipindah dan diputar mengikuti peta. Navigasi, papan arah, tiang dan karpet ikut disesuaikan.
- **Bentuk**: dua belas modul `vt_*` (Rhino 9 lewat Grasshopper, jenis 46 sampai 56), dirakit di Blender menjadi `vertikal_haram.glb` (188 KB), dipakai semua lift, tangga dan eskalator Masjidil Haram. Anak tangga eskalator bergerak di shader; pada kualitas "Sangat ringan" diam.
- **Bug yang ditemukan waktu uji jalan**: dinding tepi tangga berupa kotak miring menjorok 0,4 m ke bordes, sehingga orang yang turun tertahan. Diganti badan cembung berujung tegak (`Inclines.tsx`).
- **Uji**: 932 tes lulus, build produksi lulus. Pemain otomatis naik dan turun lewat kedua tangga gerbang, kedua eskalator dalam, lift baru, tangga teras, ramp, eskalator Al-Arqam dan tangga Marwah (18 rute, semuanya sampai). `?autopilot=umrah`, `sai` dan `latihan` berakhir `screen=complete`. Kedua bangunan eskalator luar dan tiga lift lama tidak dijalani ulang; hanya gambarnya yang diganti.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, build produksi): pelataran 65 sampai 68, Gerbang Raja Fahd 53, eskalator dalam 50 sampai 53, Al-Arqam 48 sampai 50, lantai atas 37 sampai 41. Dengan modul baru dimatikan angkanya sama.
- **Batasan**: lantai atas menggambar sekitar 350 ribu segitiga, melewati batas 300 ribu; hampir semuanya tiang marmer yang sudah ada, modul baru sekitar 5 ribu. Eskalator dalam satu bentang lurus. Letak lift Marwah berbeda 19,5 m antarsumber.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Letak dan nama benda belum ditinjau pembimbing.

## Lantai atap Masjidil Haram (2026-12-26)

Cabang `claude/lantai-atap`. Lantai pertama dari urutan yang disepakati: atap, lalu lantai Mataf bawah tanah, lalu Perluasan Raja Abdullah.

- **Jalan naik**: kedua tangga dan kedua kelompok eskalator Gerbang Raja Fahd diteruskan ke atap, bertumpuk seperti di OpenStreetMap; lift gerbang itu berhenti di tiga lantai (`config/haramStairs.ts`, `config/haramEscalators.ts`, `logic/haramLift.ts`).
- **Atap**: pelat 21 m yang bisa dipijak di seluruh bangunan utama, lajur kereta golf searah tawaf, delapan kereta parkir, loket, empat kereta berjalan yang berhenti bila ada orang di depannya (`logic/golf.ts`), garis awal putaran searah Hajar Aswad (`config/atap.ts`, `render/haram/Atap.tsx`).
- **Bentuk**: tiga modul `at_*` (Rhino 9 lewat Grasshopper, jenis 57 sampai 59), dirakit di Blender menjadi `atap_haram.glb` (96 KB).
- **Navigasi**: lantai keempat di peta, zona "Atap masjid" dibuka, rute kursi roda lewat lift. Cincin mercon yang dulu berdiri di tengah atap dibuang karena menghalangi jalan.
- **Lantai atas lebih ringan**: tiang lantai dasar tidak lagi digambar bila tertutup pelat; di satu titik ukur 300 ribu segitiga menjadi 252 ribu.
- **Uji**: 944 tes lulus, build produksi lulus. Pemain otomatis naik dan turun lewat kedua tangga dan kedua eskalator atap, lift 0 ke 2, 2 ke 0 dan 2 ke 1, dan berjalan ke tepi dalam (12 rute, semuanya sampai). `?autopilot=umrah`, `sai` dan `latihan` berakhir `screen=complete`. Peta dan panel lift dilihat pada lebar 360 px.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, build produksi): atap dekat gerbang 49 sampai 50, dekat loket 47 sampai 55, tepi dalam 40; lantai atas 39 sampai 42, Gerbang Raja Fahd 37 sampai 40, pelataran 53 sampai 63. Versi sebelumnya diukur bergantian pada saat yang sama: gerbang 38 sampai 42, lantai atas 40 sampai 42, pelataran 59 sampai 61, jadi tidak ada penurunan. Segitiga di atap paling banyak 266 ribu.
- **Batasan**: kereta belum bisa dinaiki dan putaran tawaf di atap belum dihitung; jam layanan kereta tidak ditiru; jalan naik dari Ajyad, Gerbang Raja Abdulaziz, Gerbang Umrah, dan kedua bangunan eskalator belum ada; atap Mas'a belum dibuka; belum ada jamaah lain di atap selain penumpang kereta.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Letak lajur, loket dan nama benda belum ditinjau pembimbing.
- **Status**: pemilik proyek meminta lanjut dulu ("sementara lanjut dulu", 2026-12-26); persetujuan penuh untuk lantai atap belum diberikan.

## Lantai Mataf Masjidil Haram (−1) (2026-12-26)

Cabang `claude/lantai-mataf`. Lantai kedua dari urutan yang disepakati (atap, lantai Mataf, Perluasan Raja Abdullah). Penurunannya disetujui pemilik proyek ("ya, turunkan Mataf dan serambinya", 2026-12-26).

- **Tingkat**: pelataran, Ka'bah, Hijir Ismail, Maqam Ibrahim, Zamzam, garis saf dan serambi Utsmani turun bersama 4,9 m. Angka itu **perkiraan** dan hanya ada di satu tempat (`MATAF_DROP`, `config/turunMataf.ts`). Pelat lantai dasar kini berlubang sungguhan; gambar dan tabrakannya dari daftar lubang yang sama (`config/lantaiMataf.ts`).
- **Jalan turun**: 22 tangga dan 10 eskalator, letaknya dari OpenStreetMap kecuali kelompok timur ke arah Mas'a (**penempatan simulasi**), lift barat berhenti di tiga lantai, lift timur baru (`docs/PETA-LIFT-TANGGA.md`, nomor 8).
- **Yang ikut berubah**: tawaf, jamaah, saf, peta dan navigasi, simpanan permainan, jalan dari tawaf ke sa'i, misi pengenalan interior, misi mutawwif. Sektor salat barat dan selatan di lantai dasar digeser karena letak lamanya menutup jalan turun.
- **Bentuk**: modul `lm_*` (Rhino 9 lewat Grasshopper; jenis 1 dan 29 dengan ukuran baru, dan jenis 60 untuk dinding), dirakit di Blender menjadi `lantai_mataf.glb` (171 KB).
- **Perbaikan yang ditemukan waktu uji**: tanah kota dan plafon lorong sempat menutup Mataf dari atas; misi interior macet di lantai atas dan di tangga teras (titik jalan terlalu dekat atau memotong deret tiang), dan eskalator Masjidil Haram kini juga membawa pemain di misi; tombol lantai di peta melebar keluar panel pada 360 px; tutup ujung balok lengkung menonjol di sambungan (diperbaiki di `interior.py`; `interior_haram.glb` belum dirakit ulang, jadi modul `lorong` di sana masih bentuk lama).
- **Uji**: 953 tes lulus, build produksi lulus. Pemain otomatis menempuh semua jalan turun: tangga naik dan turun, eskalator searah jalannya, dan lima perjalanan lift (59 rute, semuanya sampai). `?autopilot=umrah`, `sai`, `latihan`, `interior` dan `mw` berakhir `screen=complete`. `?autopilot=auto` (jalan otomatis berkecepatan biasa) menyelesaikan tawaf dan sampai lintasan sa'i kedua ketika batas waktu uji 230 detik habis. Peta dan tombol lift dilihat pada lebar 360 px.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, build produksi, siang): pelataran 68, lorong Mataf 73 sampai 89, lantai dasar 54, lantai atas 55 sampai 57, atap 57, Gerbang Raja Fahd 62. Segitiga per layar paling banyak sekitar 245 ribu di titik yang diukur. Tidak dibandingkan berdampingan dengan versi sebelumnya.
- **Muatan**: berkas inti 5,1 MB; semua model 14,2 MB.
- **Batasan**: tinggi 4,9 m dan batas luar lorong perkiraan; basemen di luar lorong (sepuluh ruas tangga di peta) belum dibuat; kursi roda ke Mataf hanya lewat lift; lorongnya belum berisi jamaah salat; pengikut di rombongan LED melompat setinggi lantai di tepi Mataf, tidak menapaki anak tangga.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Letak, arah eskalator dan nama benda belum ditinjau pembimbing.
- **Status**: pemilik proyek meminta lanjut ke Perluasan Raja Abdullah setelah perbaikan di bawah ("Iya, perbaiki dulu lalu lanjut Perluasan Raja Abdullah", 2026-12-26); dicatat sebagai persetujuan lantai Mataf.
- **Perbaikan sesudah tinjauan kode** (2026-12-26):
  - Lift Masjidil Haram kini jalan di semua mode Makkah, bukan hanya di misi umrah. Logikanya satu, dipakai kedua pemain (`render/useLift.ts`, `ui/LiftUi.tsx`).
  - Tinggi awal pemain dihitung di satu tempat (`startHeight`, `config/haram.ts`), jadi simpanan lama di pelataran mulai di lantai Mataf.
  - Lantai yang tercatat di atap dan di Mataf mengikuti tinggi pemain; label atap kini "Atap masjid".
  - Uji: 953 tes lulus, build lulus; `?autopilot=umrah`, `interior`, `mw`, `zamzam` dan `sai` berakhir `screen=complete`; lift dicoba di browser pada mode bebas dan umrah; simpanan lama dimuat ulang dan mulai di -4,9 m.

## Lantai dasar Masjidil Haram: tinggi, tiang dan mezanin (2026-12-26)

Cabang `claude/lantai-dasar`, dimulai dari kerja Perluasan Raja Abdullah yang belum selesai (`9107013`). Diminta pemilik proyek: "Saya merasa tinggi lantai 1 nya kok rendah ya", lalu "Lantai dasar", "Ada mezanin".

- **Tingkat**: lantai dasar 10,5 m (dulu 9,8), lantai atas ikut naik ke 10,5 dan atap ke 21. Dua mezanin di kiri dan kanan Gerbang 79 (5,25 dan 15,75), dengan pintu 78 dan 80 dan tangga luar. Dasar angkanya di `docs/ARSITEKTUR-HARAM.md` "Lantai dasar"; tinggi mezanin **perkiraan**.
- **Eskalator** gerbang Fahd kini dua ruas lewat mezanin; bantalan naiknya dipersempit dan sisinya berdinding supaya pemain tidak tersangkut.
- **Perbaikan waktu uji**: dua titik jalan misi interior digeser karena pemain memotong sudut ke rak mushaf dan eskalator. Lorong bawah tidak digambar dari jauh dan tiang digambar sampai 130 m, supaya segitiga per layar kembali di bawah 300.000.
- **Uji**: 963 tes lulus, build produksi lulus. Pemain otomatis menempuh 24 rute tangga dan eskalator; `?autopilot=umrah`, `interior`, `mw`, `zamzam` dan `sai` berakhir `screen=complete`; lift jalan di mode bebas dan umrah; simpanan lama dimuat ulang. Peta tujuh lantai muat di layar 360 px.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, build produksi, siang; laptop sedang dipakai program lain): lantai atas 43, Gerbang Raja Fahd 40, eskalator 34, mezanin 35, lantai dasar 37 sampai 48, Mataf 49 sampai 54, pelataran 30 sampai 39. Satu pengukuran di pelataran 11,9 karena jeda 7,9 detik. Tahap sebelumnya mencatat 62 di Gerbang Raja Fahd; penurunannya **belum dipastikan** karena beban laptop atau karena perubahan ini.
- **Segitiga per layar**: paling banyak 294.618 (lantai atas), batas 300.000.
- **Muatan**: berkas inti 5,1 MB; semua model 14,8 MB.
- **Batasan**: basemen belum dibuat; kursi roda tidak bisa ke mezanin; tiang di sayap 0,7 m lebih tinggi daripada sumber.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Letak dan nama belum ditinjau pembimbing.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.
- **Riset interior** (diminta sebelum pembangunan dilanjutkan): `docs/RISET-INTERIOR-HARAM.md`, dengan peta 145 pintu `docs/peta/gerbang.svg` (dibuat ulang dengan `bun tools/peta/gerbang.ts`).

## Dua gaya bangunan di lantai dasar Masjidil Haram (2026-12-26)

Cabang `claude/dua-gaya-lantai-dasar`, dari `claude/lantai-dasar`. Usulan nomor 1 di `docs/RISET-INTERIOR-HARAM.md`, disetujui pemilik proyek ("Setuju, mulai").

- **Kisi tiang cincin** dirapatkan dari setengah menjadi sepertiga modul fasad (±7,5 menjadi ±5 m, dari ukuran foto): 761 menjadi 1.649 tiang. Tiang lantai atas (164) tidak berubah. Titik jalan navigasi, zona salat selatan, lampu, rak dan pagar kuningan ikut disesuaikan.
- **Perluasan Saudi pertama**: lengkungan lancip krem bergaris emas, balok datar cokelat, tiang bulat krem dan persegi kelabu beralas hitam, plafon bercelah lampu, lantai krem dan kelabu.
- **Sayap Raja Fahd**: lengkungan putih hampir setengah lingkaran, tiang marmer putih beralas segi delapan berbukaan, kapital di 4,30 m, plafon ukir tanpa celah lampu, lantai marmer putih.
- **Cara dibuat**: `gaya` di `tools/rhino/interior.json` (1 cincin, 2 sayap), modul baru `kepala`, `kepala5`, `balok`, `tiang5`, `tiang5_kotak`; tekstur dan cahaya di `build_interior_haram.py`, batang tiang di `build_tahap2.py`. Medali di lengkungan tetap kosong sesuai aturan kaligrafi.
- **Perbaikan waktu uji**: panel plafon sayap setinggi bidang langit-langitnya sehingga bergaris-garis; titik jalan misi interior di kaki tangga teras terlalu rapat sehingga pemain diarahkan naik lagi ke tangga (kini dijaga tes yang menirukan aturan titik jalan).
- **Batas tes yang diubah**: `interior_haram.glb` dari 700 KB menjadi 1 MB (isinya 18 modul lebih banyak; tidak ikut muatan awal), jarak pagar kuningan ke sumbu tiang dari 0,8 menjadi 0,59 m.
- **Uji**: 965 tes lulus, build produksi lulus. `?autopilot=umrah`, `interior`, `mw`, `zamzam` dan `sai` berakhir `screen=complete`; lift jalan di mode bebas dan umrah; pemain otomatis menempuh 36 ruas lorong bangunan lama, semuanya sampai.
- **FPS** di laptop pemilik proyek (Intel UHD Graphics 0xA788, Chrome tanpa jendela, 1280 × 720, kualitas sedang, build produksi, siang): lantai atas 41, Gerbang Raja Fahd 41, dalam sayap 44, cincin utara 44, cincin barat 43, Mataf 43, pelataran 37 sampai 40. Sekali tercatat jeda 10 detik di lantai atas pada pemuatan pertama; tidak terulang pada tiga pengukuran berikutnya, sebabnya belum dipastikan.
- **Segitiga per layar**: paling banyak 295.742 (lantai atas), batas 300.000.
- **Perkiraan**: selang-seling lengkungan dan balok, letak tiang bulat dan persegi, tebal tiang cincin, ukuran petak lantai. Bentuk lampu gantung belum dibedakan. Lengkung lorong gerbang masih satu gaya di kedua bangunan.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Belum ditinjau pembimbing.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

### Perbaikan kaki tiang (2026-12-26, permintaan pemilik)

- **Sayap Raja Fahd** (haram-05 diperbesar): pita tegak segi delapan dengan satu pelat emas per sisi, panel miring berkisi segitiga putih, lalu satu gelung besar. Sebelumnya pita dan pelatnya tidak ada, panelnya terlalu tegak, dan gelungnya dua.
- **Perluasan pertama** (haram-01 diperbesar): alas hitam pekat (dulu kebiruan) dan lebih ramping; kaki bulat melebar halus; dua garis tipis di atasnya.
- **Kisi terpelintir**: panel berbentuk trapesium yang hanya dua segitiga membuat gambarnya tertarik ke satu arah. Panel dibagi 8 × 3 di tingkat detail terdekat (`okta(..., n=8)` di `tools/rhino/interior.py`).
- Segitiga tiang terdekat: cincin 1.424, sayap 1.344 (tingkat menengah tetap 224).

## Pintu bernomor sayap Raja Fahd (2026-12-26)

Dinding luar sayap Raja Fahd dulu hanya berisi jendela, selain Gerbang 79 dan dua pintu mezanin (78 dan 80). Sekarang 22 pintu bernomor lantai dasar ada: 64 sampai 74 dan 84 sampai 94.

- **Letak** (`config/pintuFahd.ts`): titik OpenStreetMap diproyeksikan ke dinding permainan. 18 pintu di dinding sayap; 66 dan 91 di muka depan dua bangunan eskalator (bukaannya sudah ada, sekarang bernomor); 65 dan 92 di muka belakangnya, dengan lorong baru di bawah galeri sampai kaki eskalator (lorongnya perkiraan).
- **Bentuk**: foto haram-26 (luar) dan haram-23 (dalam). Modul NURBS `pintu5` menggantikan tepat satu petak jendela; `kanopi5` melebar supaya pintu yang berdekatan (70–71, 72–73, 85–86, 87–88) berbagi satu kanopi genting hijau, seperti di foto. Ukurannya perkiraan.
- **Dua ukuran lubang**: dinding dan tabrakan dipotong selebar bukaan (2,8 m), hiasan jendela dipotong selebar satu petak (4,5 m).
- **Papan nomor** (`render/haram/PintuSayap.tsx`): semua papan satu tekstur dan satu bidang gabungan, jadi hanya satu panggilan gambar. Pintu landai (68, 74, 84, 89, 90, 93, 94) berlambang kursi roda. Lantai sayap di permainan setinggi pelataran, jadi semua pintunya tanpa anak tangga dan tidak ada bidang landai yang dibuat-buat.
- **Jalan**: tiap pintu menjadi tujuan di peta navigasi, tersambung ke lorong tengah lewat lajur di antara tiang dan ke pelataran mengikuti dinding.
- **Belum**: enam pintu basemen (75 sampai 77, 81 sampai 83; di peta bertanda lantai −1) ikut tahap basemen. Tangga bernomor 74 dan 84 disebut sumber, tetapi letaknya tidak ada di peta, jadi tidak dibuat.
- **Cacat lama yang ditemukan**: dinding sisi eskalator dalam punya tabrakan sampai 0,5 m melewati kakinya, tetapi peta rintangan mengabaikannya. Pemain otomatis tersangkut di sana saat masuk lewat Pintu 74, padahal semua test lulus. `nearEscSide` sekarang menghitungnya, dan jalan Pintu 74 dibelokkan dengan jarak samping 1 m.
- **Uji**: 972 test dan build lulus. Pemain otomatis berjalan masuk lewat 18 pintu dinding, dua arah di Pintu 74 dan 88 dan di lorong 65 dan 92; semuanya sampai. Pintu 66 dan 91 hanya diberi nomor, jalannya tidak diuji ulang. Misi umrah, interior, Mataf, Zamzam, dan sa'i selesai. Uji lift tidak tuntas diulang. HP, layar 360 px, dan tampilan malam **belum diuji**.
- **FPS** (laptop pemilik, Intel UHD, Chrome 1280 × 720, kualitas sedang, build produksi, siang): aplikasi lain sedang memakai sekitar 94% chip grafis, jadi angka mutlaknya tidak sebanding dengan catatan sebelumnya. Diukur berselang-seling di dalam sayap, lima pasang: sebelum perbaikan kaki tiang (`d05b4e7`) 17 sampai 33, nilai tengah 25; sekarang 17 sampai 44, nilai tengah 27. Tidak terlihat penurunan. Segitiga terbanyak yang terukur 280.249 (dalam sayap), sebelumnya 274.669; lantai atas di (−150, 60) 231.188.

## Basemen sayap Raja Fahd (2026-12-26)

Cabang `claude/basemen-sayap-fahd`, dari `claude/pintu-sayap-fahd`. Langkah 3 di `docs/RISET-INTERIOR-HARAM.md`. Dengan ini semua nomor pintu 64 sampai 94 ada di permainan.

- **Ruang** (`config/basemenFahd.ts`): 18.011 m² di bawah sayap, lantai −4,9 m, tinggi bersih 4,30 m (sumber: 18.000 m² dan 4,30 m). Bentuknya garis luar sayap yang dipotong di sisi dalam sampai luasnya cocok, **perkiraan**. 625 tiang diteruskan dari lantai dasar.
- **Enam pintu**: 75, 76, 77 di utara gerbang dan 81, 82, 83 di selatan, paling jauh 1,1 m dari titik peta. Modul NURBS `bf_pintu`; bentuk dan ukurannya **perkiraan** karena belum ada foto.
- **Dua tangga luar** dari pelataran, garisnya dari peta (way 948830313 dan 948830311), kemiringan 26° dan 27°. Lewat di bawah ujung bordes tangga Pintu 78 dan 80, jadi dua penyangga bordes di tiap sisi digeser 2,35 m. Lebar tangga dan pelat yang menutup kaki tangga **perkiraan**.
- **Isi**: 12 lingkaran tahfiz (karpet dan rehal kosong, tanpa mushaf dan tanpa orang), satu tempat air minum, dan saluran udara di bawah plafon. Keberadaannya dari sumber; jumlah, letak, dan bentuknya **perkiraan**.
- **Tidak disambungkan ke Mataf**: sumbernya belum ada. Rute dari basemen ke Mataf naik dulu ke pelataran; dijaga test.
- **Kursi roda**: tidak ada jalan, karena lift ke basemen belum ditemukan sumbernya. Rute bebas tangga menjawab "Tidak ada rute", seperti mezanin.
- **Beban gambar**: selama pemain di dalam basemen, bangunan di atasnya tidak digambar; dari luar, isi basemen baru digambar di dekat tangganya.
- **Nama lantai** di peta: "Lantai Mataf" menjadi "Lantai −1 (Mataf dan basemen)".
- **Uji**: 981 test dan build lulus. Pemain otomatis turun lewat keenam pintu, naik lewat 75 dan 83, menyeberang dari sisi selatan ke utara, dan tetap sampai ke Pintu 74 dan 84; semuanya sampai. Misi umrah, interior, Mataf, Zamzam, dan sa'i selesai. Lift Gerbang Raja Fahd (dasar dan lantai atas) dan lift sisi barat (Mataf dan dasar) jalan ke dua arah. Peta di layar 360 px tidak melebar ke samping. Siang dan malam sudah dilihat.
- **FPS** (laptop pemilik, Intel UHD, Chrome 1280 × 720, kualitas sedang, build produksi, siang; sebagian diukur sambil misi berjalan): di tangga utara 37, di dekat Pintu 82 43, di ujung dalam basemen 46.
- **Segitiga per layar**: di pelataran dekat tangga utara 273.148, di dalam basemen paling banyak 114.255; batas 300.000.
- **Muatan**: `lantai_mataf.glb` 209 KB (gzip 148 KB), tidak ikut muatan awal.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Belum ditinjau pembimbing.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Terbit ke manasik.kloterin.id (2026-12-26, permintaan pemilik)

Semua tahap Masjidil Haram sejak `76a78b4` digabung ke `main`, dari garis saf sampai basemen sayap Raja Fahd.

- **Ikut terbit sebelum selesai**: interior Perluasan Raja Abdullah (`9107013`). Sebelum terbit diuji: jalan dari Gerbang Al-Quds sampai Gerbang Raja Abdullah, balkon, tiga jembatan, 16 jalur eskalator, dan liftnya; semuanya sampai. Gambar lengkap dan tinjauan belum.
- **Segitiga**: satu sudut kamera uji di Gerbang Raja Abdullah mencapai 307.742, di atas batas 300.000. Dari posisi pemain di depan gerbang paling banyak 220.469.
- **Kaligrafi**: `KALIGRAFI_DIPERIKSA` tetap `false`, jadi teksnya tidak tampil.
- **Kembali ke versi lama**: `main` sebelumnya di `76a78b4`.

## Perbaikan tangga Pintu 75 sampai 78 dan 80 sampai 83 (2026-12-26, permintaan pemilik)

Cabang `claude/ruang-wanita-kereta-wudu`, dari `main` (`4a7da37`).

- **Tangga Pintu 78 dan 80 berbentuk siku** seperti di peta (`LUAR` dan `tanggaLuar` di `config/fahd.ts`): ruas pendek, bordes belok, ruas panjang sejajar dinding. Sebelumnya satu ruas lurus yang digeser 5 m, sehingga bordes atasnya menutupi lubang tangga basemen. Sekarang semua bagiannya paling sedikit 0,3 m di luar lubang itu; dijaga test.
- **Pagar ruas panjang** tidak lagi menembus lantai bordes atas; dijaga test.
- **Lubang tangga basemen dari jauh tidak lagi berisi langit**: lantai, plafon, dinding belakang dan pintu basemen selalu digambar. Tiang dan perabotnya tetap menunggu pemain mendekat, jadi dari jauh ruangnya tampak tanpa tiang.
- **Garis tepi anak tangga** tetap ada di ketiga tingkat detail modul `vt_anak`, jadi semua tangga tidak lagi tampak seperti ramp dari jarak lebih dari 11 m.
- **Papan TANGGA** di pelataran sekarang bertiang.
- **`postcss.config.json`** berisi pengaturan CSS bawaan Next.js. Tanpa berkas ini Next.js memakai pengaturan di folder induk bila ada, dan build gagal bila folder induk itu milik proyek lain yang memakai Tailwind.
- **Uji**: 981 test dan build lulus. Pemain otomatis naik dan turun di Pintu 78 dan 80, turun lewat keenam pintu basemen, dan naik lewat 75 dan 83; semuanya sampai. Siang dan malam sudah dilihat.
- **FPS** (laptop pemilik, Intel UHD, Chrome 1280 × 720, kualitas sedang, build produksi, siang): di depan tangga selatan 28 sampai 34, di depan tangga utara 30; saat yang sama di pelataran jauh 28 sampai 39. Angkanya naik turun antar pengukuran, jadi tidak bisa dibandingkan dengan catatan sebelumnya. Segitiga di depan tangga 268.514 dan 268.701; sudut kamera uji tertinggi 272.232.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API); layar 360 px.

## Ruang salat wanita, kereta listrik dan tempat wudu atap (2026-12-27)

Langkah 4 riset interior, cabang `claude/ruang-wanita-kereta-wudu`. Sumber dan yang perkiraan ada di `docs/RISET-INTERIOR-HARAM.md`, temuan 4.

- **Ruang salat wanita** di Pintu 88 (lantai dasar) dan Pintu 65 (lantai atas): sekat kisi, karpet menghadap Ka'bah, rak mushaf, kereta Zamzam, kursi salat. Pemain pria tertahan di bukaannya, pemain wanita bisa masuk.
- **Tempat wudu di atap** sayap Raja Fahd, pria dan wanita terpisah, dengan aturan masuk yang sama.
- **Kereta listrik** di lima titik. Hanya dipajang dengan kartu penjelasan; belum bisa dinaiki.
- **Bentuk**: tiga modul NURBS `at_wudu`, `at_listrik`, `at_kursi` (Rhino 9 lewat Grasshopper, jenis 73 sampai 75), dirakit di Blender ke `atap_haram.glb` (sekarang 212 KB).
- **Peta dan navigasi** memuat semua tempat itu, dengan kartu penjelasan bersumber.
- **Yang diperbaiki setelah dilihat di permainan**: kereta Pintu 5 tertutup pilar gerbang, titik Pintu 16 tidak bisa dicapai, dan tempat wudu terlalu sempit untuk dilewati.
- **Uji**: 990 test dan build lulus. Pemain otomatis sampai di semua tempat; pria dan wanita dicoba di keempat bukaan. Tangga basemen, lift barat dan tangga atap diuji ulang dan sampai. Lima misi (umrah, interior, mw, zamzam, sai) selesai. Peta di layar 360 px tidak melebar.
- **FPS** (laptop pemilik, Intel UHD, Chrome 1280 × 720, kualitas sedang, build produksi, siang): ruang 88 38, ruang 65 40, tempat wudu 35, kereta Pintu 5 43. Segitiga tertinggi dari kamera uji 269.432.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Belum ditinjau pembimbing.
- **Status**: disetujui pemilik proyek dan digabung ke `main`.

## Mezanin dan pintu Mas'a (2026-12-27)

Langkah 5 riset interior, bagian pertama; cabang `claude/mezanin-pintu-masaa`, dari `main` (`54e7b68`). Rincian letak dan sumber di `docs/ARSITEKTUR-HARAM.md`.

- **Enam pintu timur** bisa dilewati: 13, 17 (Bab Ali), 20, 21 (Jembatan Bani Syaibah), 22 (Bab Bani Syaibah), 23.
- **Pintu 15**: tangga luar ke mezanin setinggi 5,25 m di atas tepi lintasan sa'i. Tinggi, ukuran dan bentuknya **perkiraan**.
- **Bangunan Al-Arqam (Pintu 16) digeser 16 m ke utara**; muka masuknya sekarang cocok dengan peta, liftnya jadi ±16 m dari titik lift di peta.
- **Papan arah di Safa** digeser 8 m karena menutup Pintu 13. Kereta listrik Pintu 16 ikut pindah.
- **Uji**: test dan build lulus. Pemain otomatis keluar masuk di keenam pintu, naik turun tangga Pintu 15, tertahan pagar mezanin, naik turun eskalator Pintu 16, dan naik liftnya; semuanya sampai. Misi umrah dan sai selesai. Siang dan malam sudah dilihat. Peta di layar 360 px tidak melebar.
- **Segitiga** tertinggi dari kamera uji 285.069 (batas 300.000).
- **Uji ulang di laptop pemilik** (Intel UHD, Chrome 1280 × 720, kualitas sedang, build produksi, siang): luar Pintu 21 dan 22 41 sampai 44 FPS, depan tangga Pintu 15 46, lintasan dekat Pintu 17 51 sampai 55, mezanin 59 sampai 60, dalam Pintu 13 67 sampai 68. Semua pintu, tangga, eskalator dan lift Pintu 16, serta lima misi berhasil.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Belum ditinjau pembimbing.
- **Status**: sudah digabung ke `main` (`3b2735f`).

## Mas'a terang di malam hari (2026-12-27, permintaan pemilik)

Cabang `claude/masaa-malam`, dari `main` (`3b2735f`).

- **Sebab gelap**: satu-satunya lampu malam mengikuti pemain, dan bahan Mas'a tidak punya pantulan cahaya seperti interior Nabawi, Quba dan Perluasan Raja Abdullah.
- **Bahan di dalam Mas'a** (`PANTUL` di `render/haram/masaaModules.ts`) memancarkan warnanya sendiri di malam hari, tanpa lampu tambahan: lantai dasar, lantai satu, dan mezanin Pintu 15. Kuatnya `PANTUL_MALAM`; **rancangan simulasi**, bukan ukuran cahaya aslinya. Dinding luar tidak ikut menyala, dan siang tidak berubah.
- **Lampu yang mengikuti pemain** (`NearLamp`) sekarang 6,5 m di atas lantai tempat pemain berada. Sebelumnya selalu di ketinggian 6,5 m, jadi lantai atas masjid, lantai satu Mas'a dan atap disinari dari bawah. Di lantai dasar dan lantai −1 letaknya tidak berubah.
- **Uji**: 997 test dan build lulus; lima misi selesai. Malam, Magrib dan siang dibandingkan dari titik kamera yang sama.
- **FPS** (laptop pemilik, Intel UHD, Chrome 1280 × 720, kualitas sedang, build produksi): lintasan malam 49 dan 62 (siang 48 dan 52), lantai satu malam 37 dan 47, atap malam 39. Selisih antar pengukuran lebih besar daripada selisih siang dan malam.
- **Belum diuji**: HP sungguhan; HawkScan (belum ada kunci API). Ruang masjid di sebelah barat Mas'a masih gelap dari jauh.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Pantulan lantai marmer di ruang salat Masjidil Haram (2026-12-27)

Cabang `claude/pantulan-lantai`, dari `main` (`3b2735f`). Gagasannya dari cabang lama `claude/interior-plafon-lantai`; kodenya ditulis ulang untuk susunan tiang dan plafon yang sekarang.

- **Yang terpantul**: celah lampu plafon, lampu gantung, dan tiang beserta alasnya, di lantai dasar bangunan lama dan sayap Raja Fahd. Dihitung di shader lantai dari satu peta kecil yang dilihat dari atas (`data/pantulanLantai.ts`, `render/haram/lantaiKilap.ts`); adegan tidak digambar dua kali, jadi tidak ada segitiga atau berkas tambahan.
- **Kualitas**: Sedang dan Tinggi memantulkan lampu dan tiang; Rendah lampu saja, lebih lemah; Sangat ringan tidak berubah.
- **Tidak ikut terpantul**: orang, karpet, pagar, lengkungan, papan. Lantai atas, basemen, lantai Mataf, Mas'a dan Perluasan Raja Abdullah belum memakainya.
- **Uji**: 1001 test, pemeriksaan tipe dan build lulus. Keempat kualitas (siang) dan Sedang (Isya) sudah dilihat di Chrome tanpa galat shader. Waktu per gambar di mesin uji tanpa kartu grafis (Sedang, 480 × 300): 273 sampai 295 ms sebelumnya, 291 sampai 306 ms sekarang.
- **Biaya sekali saat memuat**: menyusun peta 116 sampai 144 ms di mesin uji.
- **Belum diuji**: FPS di laptop dan HP sungguhan; HawkScan (belum ada kunci API).
- **Status**: disetujui pemilik proyek dan digabung ke `main`.

## Perluasan Raja Abdullah: lebih ringan, dan masjid tersorot lampu di malam hari (2026-12-27)

Cabang `claude/abdullah-ringan-malam`, dari `main` (`54e7b68`), sudah digabung dengan `main` terbaru (`bb95781`: pintu Mas'a, cahaya malam Mas'a, pantulan lantai). Bagian dalam Mas'a memakai cahaya dari `main`; lampu sorot hanya di muka luarnya. Disetujui pemilik proyek setelah uji versi yang tayang ("Ok"). Isi ruangnya (jamaah, karpet, rak mushaf, Zamzam) tahap berikutnya.

- **Yang membuat berat**: dari dalam perluasan, jamaah Mataf dan isi Mas'a tetap digambar, dan serambi Mataf yang jauhnya 200 m digambar dua kali untuk peta bayangan.
- **Jamaah dan Mas'a** (`config/perluasan.ts` `dibalikPerluasan`, `lewatPintu`): jamaah di bangunan utama tidak digambar bila pemain dan kameranya di dalam atau di balik gedung, kecuali yang segaris dengan pintu sisi Ka'bah atau jembatan. Isi Mas'a tidak digambar dari dalam gedung. Serambi Mataf **tetap** digambar, karena lorong kehormatan segaris dengan Gerbang Al-Quds dan Ka'bah.
- **Bayangan jauh** (`InstLod.tsx` `SHADOW_FAR`): modul yang lebih jauh dari 160 m ditambah dua kali jari-jarinya tidak masuk peta bayangan. Berlaku di semua tempat.
- **Orang yang sangat jauh** (`people/crowdLod.ts` `crowdSeen`): di kawasan Masjidil Haram, lebih dari 240 m tidak digambar, kecuali kameranya di atas 25 m.
- **Lampu sorot malam** (`stoneStyle.ts`, `userData.sorot`): bahan muka luar, menara, gerbang, bangunan eskalator, dinding Mas'a, pelataran, atap dan lantai perluasan menyala sebesar warnanya sendiri, paling terang di kaki dinding. Penuh malam dan Isya, 45% saat Magrib dan Subuh, mati siang. Tidak menambah lampu atau panggilan gambar. Terang dan warnanya **perkiraan**.
- **Segitiga per layar**, kualitas tinggi: 112 pandangan (14 titik, 8 arah) paling banyak 299.000 (diukur setelah digabung), sebelumnya sudut terberat 412.000. Di sudut uji kualitas sedang: lorong 337.000 menjadi 257.000, pintu timur laut 320.000 menjadi 267.000.
- **Tampilan siang**: tujuh pandangan dari dalam gedung dibandingkan per titik gambar dengan versi sebelumnya. Yang berbeda hanya angka penghitung uji dan, di jembatan barat, orang yang berjalan di kejauhan.
- **Uji**: setelah digabung, 1010 test dan build lulus, misi interior dan umrah selesai. Misi sai diuji sebelum digabung. Sebelum perubahan ini, semua pintu, 16 lajur eskalator, lift, jembatan, balkon dan delapan dinding terpanjang sudah dijalani; tabrakannya tidak diubah.
- **Belum diuji**: FPS di laptop dan HP sungguhan. Belum ditinjau pembimbing.
- **Status**: disetujui pemilik proyek dan digabung ke `main`.

## Isi ruang Perluasan Raja Abdullah (2026-12-27)

Cabang `claude/abdullah-isi-ruang`, dari `main` (`eb017aa`). Lantai dasar gedung utara yang tadinya kosong sekarang berisi jamaah, karpet, sekat, rak mushaf, wadah Zamzam dan papan petunjuk.

- **Empat area karpet** (`config/perluasanSalat.ts`): dua di tiap sisi lorong kehormatan. Susunan safnya sama dengan bangunan utama: delapan saf pria di depan, empat saf wanita di belakang sekat kisi. Semua karpet dan jamaah menghadap Ka'bah.
- **Jumlah** (`data/perluasanIsi.ts`): 451 lembar karpet, 48 sekat, 36 rak mushaf di pilar, 28 wadah Zamzam, 8 papan tiga bahasa, 1107 tempat salat.
- **Titik layanan** (`data/haramFacilities.ts`): dua tempat minum Zamzam, satu rak mushaf, satu papan informasi; tiga yang pertama bisa dituju lewat navigasi. Teks papan informasi masuk `docs/TINJAUAN.md` dengan status belum ditinjau.
- **Jamaah** (`data/perluasanJamaah.ts`): 55% dari jumlah kerumunan pilihan kualitas. Sedikit di atas separuhnya salat atau duduk di saf; sisanya berjalan di lorong, minum Zamzam, atau petugas gerbang. Pemain tidak bisa menembus orang yang sedang salat, sama seperti di bangunan utama (`logic/prayBarrier.ts` sekarang menampung lebih dari satu kerumunan).
- **Yang tertutup dinding tidak digambar**: dari pelataran utara, isi gedung hanya digambar bila segaris dengan gerbang atau pintunya (`lewatBukaan`); dari dalam gedung, serambi Mataf hanya digambar bila segaris dengan pintu sisi Ka'bah atau jembatan. Orang di saf digambar sampai 85 m, yang berjalan sampai 130 m.
- **Segitiga per layar**, kualitas tinggi, 26 titik kali 8 arah: paling banyak 296.000. Satu pembacaan 321.000 di poros r225 terjadi saat halaman masih memuat; diukur ulang selama 40 detik, tetap di 173.000 sampai 180.000.
- **Uji**: 1020 test, pemeriksaan tipe dan build lulus. Jalur semua jamaah dan jalur navigasi diperiksa tidak menembus benda.
- **Penataan simulasi**: letak, luas dan jumlah area, letak area wanita, rak, wadah dan papan. Tidak ada sumber yang menyebut letaknya.
- **Belum dikerjakan**: lantai atas gedung ini masih tanpa karpet dan jamaah.
- **Belum diuji**: FPS di laptop dan HP sungguhan. Belum ditinjau pembimbing.
- **Status**: disetujui pemilik proyek ("tayangkan") dan digabung ke `main`.

## Isi lantai atas Perluasan Raja Abdullah (2026-12-27)

Cabang `claude/abdullah-lantai-atas`, dari `main` (`767ad86`). Lantai atas gedung utara yang tadinya kosong sekarang berisi jamaah, karpet, sekat, rak mushaf, wadah dan tempat minum Zamzam, papan petunjuk.

- **Empat area karpet** (`config/perluasanSalat.ts` `KA_SALAT_ATAS`): dua di tiap sisi, di antara halaman berkubah kaca dan di antara eskalator dalam dan luar. Di atas area lantai dasar tidak ada lantai, jadi letaknya bergeser. Susunan safnya sama.
- **Jumlah** (`data/perluasanIsi.ts`, semua fungsinya sekarang menerima lantai): 286 lembar karpet, 26 sekat, 38 rak mushaf, 12 wadah Zamzam, 8 papan, 718 tempat salat.
- **Titik layanan**: dua tempat minum Zamzam yang bisa dituju lewat navigasi, dan satu papan informasi. Teks papan lantai dasar ikut diperbarui. Keduanya di `docs/TINJAUAN.md`, belum ditinjau.
- **Rute lantai atas diperbaiki** (`config/perluasanDasar.ts` `kaAtas`): rute lama ke balkon kubah menembus tiang dan poros lift. Sekarang semua ruasnya di tengah deret tiang, ada juga di sisi timur, dan diperiksa test. Tujuan baru: area salat lantai atas barat dan timur, balkon timur.
- **Jamaah** (`data/perluasanJamaah.ts`): tambahan 30% dari jumlah kerumunan pilihan kualitas. Penghalang lembut di depan orang salat berlaku per lantai (`logic/prayBarrier.ts`).
- **Yang tertutup pelat tidak digambar** (`config/perluasan.ts` `lewatRuangKosong`): orang dan benda di lantai lain hanya digambar bila garis pandangnya lewat ruang kosong atau lubang eskalator.
- **Segitiga per layar**, kualitas tinggi, 12 titik kali 8 arah: paling banyak 263.000.
- **Uji**: 1028 test, pemeriksaan tipe dan build lulus. Dua belas jalan otomatis di lantai atas (`tools/browser-test/haram/rute-lantai-atas.json`) dan misi interior, umrah dan sai selesai.
- **Penataan simulasi**: letak, luas dan jumlah area, rak, wadah, tempat minum dan papan. Tidak ada sumber yang menyebut letaknya.
- **Belum diuji**: FPS di laptop dan HP sungguhan. Belum ditinjau pembimbing.
- **Status**: disetujui pemilik proyek ("tayangkan lantai atas") dan digabung ke `main`.

## Bentuk tangga luar dan Jembatan Ajyad (2026-12-27)

Cabang `claude/bentuk-tangga`, dari `main` (`44d891a`). Risetnya di `docs/RISET-TANGGA.md`.

- **Tangga luar Pintu 78 dan 80** (`config/fahd.ts` `LUAR`, `render/haram/Inclines.tsx` `TanggaLuar`, `render/haram/pagarBatu.ts`): badan pejal marmer abu-abu, tembok batu putih berpanel dengan tiang berpuncak silinder, bordes lebih panjang, papan menempel di badannya. Tidak ada lagi tiang di bawah dan pagar kuningan. Tinggi bordes tetap 5,25 m (foto: sekitar 3 m) karena terikat mezanin.
- **Jembatan Ajyad** (`config/jembatanAjyad.ts`, `render/haram/JembatanAjyad.tsx`): ramp 88 × 12 m dari pelataran selatan ke lantai atas, bisa dinaiki, dan orang bisa lewat di bawah bagian tingginya.
- **Pintu 3 pindah ke lantai atas** (`Gate.atas`, `GateSpec.y`): di lantai dasar dindingnya tertutup, dengan papan penunjuk di dalam. Lorong lantai dasar di belakangnya masih ada. Rute lantai dasar yang dulu lewat Pintu 3 memakai gerbang lain.
- **Rute baru**: pelataran → jembatan → Pintu 3 → teras selatan yang memandang Ka'bah, tersambung ke teras barat dan sayap Raja Fahd. Sebagian pengunjung kerumunan memakai jembatan ini; jumlah orang tidak bertambah.
- **Simpanan di tengah tangga atau ramp pejal** (`tinggiPejal`): pemain muncul lagi di atas permukaannya, bukan di dalam batunya.
- **Segitiga per layar**, kualitas tinggi, 7 titik kali 8 arah: paling banyak 305.000, di teras selatan (301.000 di `main`, titik yang sama), jadi masih sedikit di atas batas 300.000. Bordes Pintu 80 turun dari 311.000 menjadi 299.000.
- **Uji**: 1038 test, pemeriksaan tipe dan build lulus. Sembilan belas jalan otomatis (`rute-tangga.json`) dan misi interior, umrah dan sai selesai.
- **Jalan otomatis lama yang gagal**: 4 dari 18 di `rute-pintu.json` (eskalator naik b1 dan t1, turun b1, tahan dinding luar), semuanya di Perluasan Raja Abdullah. Hasilnya sama di `main`, jadi bukan dari tahap ini; penyebabnya belum diperiksa.
- **Belum dikerjakan**: tembok lubang tangga basemen, tangga kiri Gerbang Raja Abdulaziz, ramp Syubaikah, jalur kedua Jembatan Ajyad yang menyusuri sisi luar masjid.
- **Belum diuji**: FPS di laptop dan HP sungguhan. Keadaan Jembatan Ajyad tahun 2026 belum dipastikan.
- **Status**: disetujui pemilik proyek ("Tayangkan") dan digabung ke `main`.

## Tembok lubang tangga basemen (2026-12-27)

Cabang `claude/tembok-basemen`, dari `main` (`e7f40c8`).

- **Tembok batu** (`data/haramVertikal.ts` `tembokBasemen`): pagar kuningan di tepi kedua lubang tangga basemen (Pintu 75–77 dan 81–83) diganti tembok batu berpanel yang sama dengan tangga Pintu 78 dan 80. Ukuran lubang, tangga dan tabrakannya tidak berubah.
- **Pegangan kuningan** di kedua sisi tangganya tetap ada, digeser 12 cm ke dalam supaya tidak menembus tembok.
- **Papan petunjuk** dinaikkan dan diberi tiang, di belakang tembok ujung.
- **Perkiraan**: gaya temboknya mengikuti tangga di sebelahnya. Tembok bermotif bintang di foto F1 (`docs/RISET-TANGGA.md`) belum pasti milik lubang tangga ini, jadi motifnya tidak dipakai.
- **Segitiga per layar**, kualitas tinggi, 4 titik kali 8 arah: paling banyak 300.000.
- **Uji**: 1041 test, pemeriksaan tipe dan build lulus. Delapan jalan otomatis (`rute-basemen.json`) dan misi interior selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan") dan digabung ke `main`.

## Tangga di kiri Gerbang Raja Abdulaziz (2026-12-27)

Cabang `claude/tangga-gerbang-1`, dari `main` (`c150f6c`).

- **Tangga tiga ruas** (`config/tanggaGerbang1.ts`, `render/haram/Inclines.tsx` `TanggaGerbang1`): di sudut antara gerbang dan sayap Raja Fahd, badan marmer abu-abu, tembok batu yang sama dengan tangga Pintu 80, bordes atas 2,9 m, dan bukaan gelap di bawahnya. Bisa dinaiki dan diturunkan.
- **Pintu di bordes atas tertutup**, dengan papan "Belum dibuka di simulasi ini": nomor pintu dan ruang di baliknya belum bersumber.
- `TanggaLuar` dipecah: `badanTangga` dan `TanggaBatu` dipakai bersama kedua tangga. Bentuk tangga Pintu 78 dan 80 tidak berubah.
- **Segitiga per layar**, kualitas tinggi, 3 titik kali 8 arah: paling banyak 290.000.
- **Uji**: 1045 test, pemeriksaan tipe dan build lulus. Sembilan jalan otomatis (`rute-gerbang-1.json`), termasuk Pintu 94 di sebelahnya, serta misi interior dan umrah selesai.
- **Belum dikerjakan**: tangga serupa di kanan gerbang (foto F7), karena fotonya belum pasti di gerbang ini.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan ketiganya") dan digabung ke `main`.

## Fasad luar dan gerbang Masjidil Haram (2026-12-27)

Cabang `claude/fasad-haram`, di atas `claude/tangga-gerbang-1`. Acuan bentuk: `docs/RISET-FASAD.md`.

- **Dinding luar** bangunan utama dan kedua bangunan eskalator memakai modul baru setinggi penuh 21 m (`fasad_haram.glb`, `render/haram/fasadModules.ts`, `render/haram/Fasad.tsx`): alas granit, marmer abu-abu, pita dan fris emas-hijau, jendela kisi emas, petak masyrabiyah, pintu berlengkung dengan kanopi genting hijau, lis bergigi dan bola di puncak.
- **Tujuh gerbang** lantai dasar (1, 5, 30, 35, 39, 40, 79) menjadi portal tiga lengkung bertiang, berserambi dua lantai, dengan tiga pintu. Ketiga pintunya bisa dilewati; tiang dan dinding di antaranya padat bagi pemain dan jamaah (`padatGerbang`).
- Pelat lantai atas dan plafon lantai dasar berhenti di punggung gerbang (`takikSerambi`), supaya tidak menjorok ke serambi.
- **Papan**: nama gerbang sekarang di atas pintu tengah, lebih kecil dari sebelumnya; di sisi dalam "Ke Mataf" diganti "Keluar · Pintu …", karena papannya dibaca orang yang berjalan ke luar.
- **Medali dan bidang di atas pintu dibiarkan kosong**: aslinya bertulisan, dan kaligrafinya belum ada berkas yang diperiksa.
- **Muatan**: berkas baru 909 KB, diunduh setelah kawasan Haram tampil; sebelum itu dindingnya batu polos.
- **Segitiga per layar**, kualitas tinggi, 19 titik kali 8 arah: paling banyak 300.000 (teras selatan).
- **Uji**: 1051 test, pemeriksaan tipe dan build lulus. Empat belas jalan otomatis lewat gerbang (`rute-gerbang.json`) dan sembilan di tangga Gerbang 1 lulus; misi interior dan umrah selesai.
- **Belum dikerjakan**: fasad timur Mas'a, Perluasan Raja Abdullah, Bab Ajyad (Pintu 3), menara.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan ketiganya") dan digabung ke `main`.

## Pegangan tangan tangga basemen (2026-12-27)

Cabang `claude/pegangan-basemen`, di atas `claude/fasad-haram`. Diambil dari cabang `claude/tembok-tangga-basemen` (sesi lain) atas permintaan pemilik.

- Pagar kuningan berjeruji di dalam lubang tangga Pintu 75–77 dan 81–83 diganti pegangan tangan kuningan yang menempel di kedua dinding, 0,9 m di atas anak tangga (`relingBasemen`, `reling`). Ukuran dan bentuknya **perkiraan**. Tabrakannya tidak berubah.
- **Ditahan**: tembok 1,2 m (dasarnya satu foto yang belum pasti) dan motif bintang (perlu foto dekat).
- **Uji**: 1052 test, pemeriksaan tipe dan build lulus; delapan jalan otomatis (`rute-basemen.json`) lulus.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan ketiganya") dan digabung ke `main`.

## Menara Masjidil Haram (2026-12-27)

Cabang `claude/menara-haram`, dari `main` (`0047de1`). Acuan: `docs/RISET-MENARA.md`.

- **Tiga belas menara** (`menara_hr89`, `menara_hr137` di `fasad_haram.glb`; penataan `config/menaraHaram.ts`): badan marmer persegi, segi delapan, balkon bertiang, batang ubin putih, kubah berusuk dan pucuk emas. Searah gerbang di dekatnya. Letak dan tinggi tidak berubah.
- **Ruang salat lebih lega**: menara di dalam garis dinding mulai dari atap. Sebelumnya alasnya menelan tiang dan rak, dan menghalangi jalur ramp di dekat Gerbang Umrah (jarak ke sumbunya 1,5 m).
- Menara yang beralas sampai tanah sekarang ikut diperiksa di jalur jamaah (`diMenara`).
- **Malam**: menara disorot lebih terang daripada dinding.
- **Muatan**: menara lama dibuang dari `masjid.glb` (1.035 menjadi 766 KB, muatan awal); `fasad_haram.glb` 909 menjadi sekitar 1.240 KB, diunduh setelah kawasan tampil. Skrip `build_tahap2.py` tidak lagi membuat menara; GLB-nya dipangkas langsung, tidak dibangun ulang.
- **Segitiga per layar**, kualitas tinggi, 10 titik kali 8 arah: paling banyak sekitar 303.000 (Mataf), sedikit di atas batas 300.000.
- **Uji**: 1054 test, pemeriksaan tipe dan build lulus; 15 jalan otomatis (`rute-menara.json`, `rute-gerbang.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan menara") dan digabung ke `main`.

## Bab Ajyad, Pintu 3 (2026-12-27)

Cabang `claude/bab-ajyad`, dari `main` (`454f072`). Acuan: `docs/RISET-FASAD.md`.

- **Portal 25 m berlengkung satu dihapus**: foto udara 2019 tidak memperlihatkan portal di ujung Jembatan Ajyad. Kaki portal di pelataran ikut hilang, jadi kolong jembatannya lebih lapang.
- **Penggantinya** (`fs_ajyad`, `PINTU_ATAS`, `PintuAtas` di `Gates.tsx`): dinding yang menerus dengan tiga pintu di lantai atas, tritisan rata, dan papan nama di bibir tritisan. Ketiga pintunya bisa dilewati.
- Dinding tepi dan balok jembatan diperpanjang sampai muka dinding masjid.
- **Segitiga per layar**, kualitas tinggi, 5 titik kali 8 arah: paling banyak 300.000 (teras selatan).
- **Uji**: 1055 test, pemeriksaan tipe dan build lulus; 23 jalan otomatis (`rute-ajyad.json`, `rute-tangga.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan") dan digabung ke `main`.

## Fasad Mas'a (2026-12-27)

Cabang `claude/fasad-masaa`, dari `main` (`93965e4`). Acuan: `docs/RISET-FASAD.md`.

- **Dinding luar setinggi 30 m** diganti: petak lengkung besar tiap ±10 m (`ms_*` di `fasad_haram.glb`, penataan `render/haram/fasadMasaa.ts`), menggantikan tiga tingkat modul `fasad`.
- **Bab As-Salam dan Gerbang An-Nabi** rata dengan dinding; portal 31 m dihapus.
- **Bangunan eskalator Al-Arqam dan tangga Marwah** dilapisi fasad, dinaikkan setinggi atap Mas'a, dan diberi kaca atap. Ruang dalamnya tidak berubah.
- **Kubah Marwah** ditambahkan. Pintu 17 digeser 5 cm supaya tidak bertumpuk dengan petak Bab As-Salam.
- **Berkas** `fasad_haram.glb` 1.255 → 1.544 KB (diunduh setelah kawasan Haram tampil).
- **Segitiga per layar**, kualitas tinggi, 8 titik kali 8 arah: paling banyak 294.000 (Mataf); di pelataran timur 242.000.
- **Uji**: 1.060 test, pemeriksaan tipe dan build lulus; 15 jalan otomatis (`rute-masaa.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan fasad Mas'a") dan digabung ke `main`.

## Jalur kedua Jembatan Ajyad (2026-12-27)

Cabang `claude/jalur-ajyad-timur`, dari `main` (`dbcd15c`). Acuan: `docs/RISET-TANGGA.md`.

- **Jalur layang ±281 m** dari puncak Jembatan Ajyad, menyusuri dinding tenggara, mengitari ujung Safa, lalu turun 1:10 ke pelataran timur (`config/jalurAjyad.ts`, `render/haram/JalurAjyad.tsx`). Bisa dilalui dua arah, dan pelataran di bawahnya tetap bisa diseberangi.
- **Ramp utama** dari 1:7,9 menjadi 1:7: bagian mendatarnya dipanjangkan supaya mulut cabangnya muat.
- **Navigasi**: tujuan baru "Jalur timur Jembatan Ajyad"; sebagian jamaah berjalan di jalur ini.
- **Segitiga per layar**, kualitas tinggi, 8 titik kali 8 arah: paling banyak 293.000.
- **Uji**: 1.066 test, pemeriksaan tipe dan build lulus; 27 jalan otomatis (`rute-jalur-ajyad.json`, `rute-ajyad.json`, `rute-masaa.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan jalur Ajyad") dan digabung ke `main`.

## Fasad Perluasan Raja Abdullah (2026-12-28)

Cabang `claude/fasad-abdullah`, dari `main` (`e7fe8b4`). Acuan: `docs/RISET-FASAD.md`.

- **Dinding luar 35,5 m** diganti: lengkung tinggi tiap ±10,6 m yang disela gerbang menonjol; sisi Ka'bah bergerbang, berujung jembatan, dan berjendela ramping di atas teras berkubah kecil (`ka_*` di `fasad_haram.glb`, penataan `render/haram/fasadAbdullah.ts`). Tiga tingkat jendela lama dihapus.
- **Tingkat atas 35,5 sampai 42 m** yang tadinya polos kini berjendela ramping.
- **Tabrakan dinding** maju 1 m, sampai muka batunya.
- **Berkas** `fasad_haram.glb` 1.544 → 1.737 KB (diunduh setelah kawasan Haram tampil).
- **Segitiga per layar**, kualitas tinggi, 29 titik kali 8 arah: paling banyak 295.000 (ambang gerbang utara).
- **Rute uji diperbaiki**: tes "TAHAN dinding" di `rute-pintu.json` dan `rute-eskalator.json` mulai dari dalam gedung sejak garis dindingnya diperbarui; diganti tiga tes baru (sisi Ka'bah, utara, barat). Tiga rute eskalator lama di `rute-pintu.json` dihapus karena sudah digantikan `rute-eskalator.json`.
- **Uji**: 1.071 test, pemeriksaan tipe dan build lulus; 45 jalan otomatis (`rute-pintu.json`, `rute-eskalator.json`, `rute-lantai-atas.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan fasad") dan digabung ke `main`.

## Ramp Syubaikah (2026-12-28)

Cabang `claude/ramp-syubaikah`, dari `main` (`ba04f3d`). Acuan: `docs/RISET-TANGGA.md`.

- **Ramp ±167 m** dari pelataran barat ke lantai atas, mengitari bangunan eskalator utara, 1:12 (`config/rampSyubaikah.ts`, `render/haram/RampSyubaikah.tsx`). Bisa dilalui dua arah, dan kolongnya bisa dilewati.
- **Pintu baru** di lantai atas, di dinding ujung utara sayap Raja Fahd.
- **Navigasi**: tujuan baru "Ramp Syubaikah"; sebagian jamaah berjalan di ramp ini.
- **Kode bersama**: geometri jalur layang dipindah ke `render/haram/jalurLayang.ts`, dipakai jalur Ajyad dan ramp ini.
- **Segitiga per layar**, kualitas tinggi, 11 titik kali 8 arah: paling banyak 273.000.
- **Uji**: 1.077 test, pemeriksaan tipe dan build lulus; 54 jalan otomatis (`rute-syubaikah.json`, `rute-tangga.json`, `rute-eskalator.json`, `rute-jalur-ajyad.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan ramp") dan digabung ke `main`.

## Muka Gerbang Raja Abdullah (2026-12-28)

Cabang `claude/gerbang-abdullah`, dari `main` (`7b3d64f`). Acuan: `docs/RISET-FASAD.md`.

- **Portal lama** berlengkung lancip tunggal diganti modul `ka_gerbang`: tiga lengkung luar di atas empat tiang, tiga lengkung dalam berpintu, tiga jendela berbalkon, deret relung, pilar batu bertingkat, pelipit dan pagar puncak. Lebar 38 m, puncak 44 m.
- **Jalannya** tetap tiga pintu 7 × 13 m. Keempat tiang baru padat dan dikenal navigasi serta jamaah.
- **`gateGeo.ts` dihapus**: tidak ada lagi yang memakainya.
- **Berkas** `fasad_haram.glb` 1.737 → 2.061 KB (batas test naik dari 1,9 ke 2,1 MB); diunduh setelah kawasan Haram tampil.
- **Segitiga per layar**, kualitas tinggi, 5 titik di sekitar gerbang kali 8 arah: paling banyak 259.000. Kamera foto udara di depan gerbang (tinggi 30 m, tidak bisa dicapai pemain) 375.000.
- **Uji**: 1.076 test, pemeriksaan tipe dan build lulus; 33 jalan otomatis (`rute-gerbang-abdullah.json`, `rute-pintu.json`, `rute-lantai-atas.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Ok", atas pertanyaan boleh ditayangkan) dan digabung ke `main`.

## Bangunan di atas atap Perluasan Raja Abdullah (2026-12-28)

Cabang `claude/atap-abdullah`, dari `main` (`6855dd2`). Acuan: `docs/RISET-FASAD.md`.

- **Berkas baru** `atap_abdullah.glb` (206 KB, `tools/blender/build_atap_abdullah.py`), diunduh setelah kawasan Haram tampil: empat bangunan panjang, dua belas atap kaca berangka geser, kubah utama segi delapan dengan serambinya, dan empat kubah kecil. Penataan: `render/haram/atapAbdullah.ts`.
- **Menggantikan** atap kaca sederhana (`atap_kaca`) dan lima kubah putih polos. Modul `atap_kaca` masih ada di `masjid.glb` tetapi tidak dipakai lagi.
- **Hanya gambar**: atap 42 m tidak bisa didatangi, jadi tanpa tabrakan. Dari dalam gedung tidak digambar, dan langit di atas halaman tetap terlihat.
- **Segitiga per layar**, kualitas tinggi, 21 titik kali 8 arah: paling banyak 275.000. Kamera foto udara di depan gerbang (tidak bisa dicapai pemain) lebih dari 300.000.
- **Uji**: 1.079 test, pemeriksaan tipe dan build lulus; 33 jalan otomatis (`rute-gerbang-abdullah.json`, `rute-pintu.json`, `rute-lantai-atas.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan") dan digabung ke `main`.

## Ujung Safa yang membulat (2026-12-28)

Cabang `claude/ujung-safa`, dari `main` (`36236a8`). Acuan: `docs/RISET-FASAD.md`.

- **Dinding ujung selatan Mas'a** kini membulat, menonjol 12 m: tiga lengkung besar bertiang dan empat jendela sempit (`ms_safa`), dengan kubah merah di atas leher berjendela (`ms_kubah`). Ukuran dan benda padatnya di `config/ujungSafa.ts`; denah peta ikut berubah.
- **Tidak berubah**: ruang di dalam Mas'a, batu Safa, lintasan dan hitungan sa'i.
- **Cacat lama dibetulkan**: sisi dalam lubang jendela dan lengkung di semua modul `fasad_haram.glb` menghadap ke arah yang salah (fungsi `lubang`), jadi dari dekat tampak celah langit, misalnya di atas Gerbang An-Nabi.
- **Berkas** `fasad_haram.glb` 2.061 → 2.460 KB (batas test naik dari 2,1 ke 2,5 MB); diunduh setelah kawasan Haram tampil.
- **Segitiga per layar**, kualitas tinggi, 8 titik kali 8 arah: paling banyak 266.000.
- **Uji**: 1.082 test, pemeriksaan tipe dan build lulus; 41 jalan otomatis (`rute-ujung-safa.json`, `rute-masaa.json`, `rute-jalur-ajyad.json`, `rute-gerbang.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan keduanya") dan digabung ke `main`.

## Tempat minum bermotif bintang di pelataran barat (2026-12-28)

Cabang `claude/tempat-minum-pelataran`, dari `main` (`36236a8`). Acuan: `docs/RISET-TANGGA.md` F1.

- **Koreksi riset**: tembok bermotif bintang segi delapan di F1 dulu diduga tembok lubang tangga basemen. Setelah fotonya diperbesar tampak deretan keran, jadi itu tempat minum. Tembok basemen tidak diubah. Pemilik memilih membuatnya sebagai tempat minum.
- **Bentuk** (`config/tempatMinum.ts`, `render/haram/tempatMinumGeo.ts`, `TempatMinum.tsx`): tembok putih 9,1 m dengan tujuh bintang bersambung pita, pijakan rendah, bak, dan sandaran dengan 11 keran. Motif digambar sendiri dari susunan di foto.
- **Bisa dipakai**: titik minum `zamzam_fahd`, masuk peta dan rute. Papan arah di dalam Gerbang Raja Fahd kini menunjuk ke sini sebagai air minum terdekat.
- **Perkiraan**: semua ukuran, letak (digeser ke luar dari letak di foto supaya jalan ke Pintu 78 terbuka), muka belakang, dan anggapan bahwa airnya Zamzam. Tahun fotonya 2015; keadaan sekarang belum dipastikan.
- **Segitiga per layar**, kualitas tinggi, 3 titik di sekitarnya kali 8 arah: paling banyak 242.000.
- **Uji**: 1.084 test, pemeriksaan tipe dan build lulus; 45 jalan otomatis (`rute-tempat-minum.json`, `rute-tangga.json`, `rute-basemen.json`, `rute-pintu.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan keduanya") dan digabung ke `main`.

## Jembatan pendek dari jalur Ajyad ke masjid (2026-12-28)

Cabang `claude/jembatan-pendek-ajyad`, dari `main` (`5425140`). Acuan: `docs/RISET-TANGGA.md` F3.

- **Jembatan baru** (`config/jembatanPendek.ts`, `render/haram/JembatanPendek.tsx`): ±13 m, dari jalur timur Jembatan Ajyad langsung ke ruang salat lantai atas di samping Gerbang Ajyad (Pintu 5). Dinding tepi jalur sekarang terbuka di mulutnya; mulut itu melebar serong di sisi gerbang.
- **Pintu lantai atas baru** di dinding masjid, berpapan "Lantai atas" di luar dan "Jembatan Ajyad · keluar" di dalam. Masuk peta dan rute; pejalan dari pelataran timur kini lewat sini, jadi bagian jalur antara jembatan ini dan ramp utama lebih sepi.
- **Kode bersama**: bingkai pintu ramp Syubaikah dipindah ke `jalurLayang.ts` dan dipakai keduanya.
- **Perkiraan**: lebar, serong, bentuk dan nama pintunya. Pagar bercelah di sisi luarnya (F3) belum ditiru.
- **Segitiga per layar**, kualitas tinggi, 5 titik kali 8 arah: paling banyak 273.000.
- **Uji**: 1.093 test, pemeriksaan tipe dan build lulus; 21 jalan otomatis (`rute-jembatan-pendek.json`, `rute-jalur-ajyad.json`, `rute-ajyad.json`, `rute-ujung-safa.json`); misi interior dan umrah selesai.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan jembatan") dan digabung ke `main`.

## Marmer dinding dan tiga kubah atap (2026-12-28)

Cabang `claude/batu-tiga-kubah`, dari `main` (`48d2d62`). Acuan: `docs/RISET-FASAD.md`.

- **Marmer** di seluruh `fasad_haram.glb` (dinding, gerbang, alas menara, Mas'a, Perluasan Raja Abdullah): urat kuat yang arah dan terangnya berbeda di tiap lempeng 1 × 0,93 m. Dibuat dari derau acak (`lembar_marmer`), tanpa piksel foto. Coraknya berulang tiap 4 × 5,6 m.
- **Tiga kubah** atap sayap Raja Fahd: modul baru `fs_kubah`, menggantikan `kubah` di `masjid.glb` (yang kini tidak dipakai lagi). Puncak 33 m dan 32 jendela dari sumber; gayanya dari F11. Tapak padatnya ikut disesuaikan (`KUBAH_ATAP`).
- **Kubah ujung Marwah** memakai model kubah Safa yang diperkecil, warna merah batanya sama.
- **Berkas** `fasad_haram.glb` 2.460 → 2.982 KB (batas test naik dari 2,5 ke 3 MB); diunduh setelah kawasan Haram tampil.
- **Segitiga per layar**, kualitas tinggi, 6 titik kali 8 arah: paling banyak 307.000 (atap dekat kubah) dan 305.000 (Mataf), sedikit di atas batas 300.000. Di `main` pada titik yang sama 307.000 dan 304.000, jadi bukan akibat tahap ini.
- **Uji**: 1.094 test, pemeriksaan tipe dan build lulus; 35 jalan otomatis (`rute-kubah-atap.json`, `rute-gerbang.json`, `rute-tangga.json`); misi interior dan umrah selesai.
- **Belum sesuai F11** (urutan usulan): dinding sekeliling Mataf, atap masjid lama yang polos, kompleks bertingkat di utara Perluasan Raja Abdullah, warna menara (sengaja mengikuti foto).
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan, lalu lanjut dinding sekeliling Mataf") dan digabung ke `main`.

## Dinding sekeliling Mataf (2026-12-28)

Cabang `claude/dinding-mataf`, dari `main` (`ada9b9f`). Acuan dan perbedaannya: `docs/RISET-FASAD.md`.

- **Satu lengkung besar per ±15 m**, dari lantai Mataf sampai teras, menggantikan deret lengkung 5,6 m beserta lenteranya, lengkung tepi lorong, dan pagar tepi lantai dasar. Pilar batu abu-abu, balok berpanel dengan pegangan, medali kosong, dan talang krem yang menjorok. Mencakup semua sisi, termasuk sisi timur yang tidak berserambi.
- **Aturan** di `config/dindingMataf.ts` (letak pilar, sudut, tapak tabrakan), bentuk di `render/haram/dindingMatafGeo.ts`. Pilar di sisi barat daya, selatan dan tenggara digeser supaya semua jalan di peta lewat sedikitnya 2 m dari muka pilar.
- **Tidak dipakai lagi**: modul `lengkung` dan `lentera` di `masjid.glb`, `lm_lengkung` di `lantai_mataf.glb`. Masih ikut di berkasnya.
- **Segitiga per layar**, kualitas tinggi, 6 titik kali 8 arah: di Mataf (−40, 30) turun dari 304.000 ke 227.000. Tertinggi 305.000 di atap dekat kubah (di `main` 307.000), masih sedikit di atas batas 300.000.
- **Uji**: 1.100 test, pemeriksaan tipe dan build lulus; 76 jalan otomatis (`rute-dinding-mataf.json`, `rute-tangga.json`, `rute-basemen.json`, `rute-lantai-atas.json`, `rute-eskalator.json`); misi interior dan umrah selesai.
- **Perkiraan**: semua ukuran selain jarak ±15 m. Di foto 2019 sisi timur berbukaan persegi, bukan lengkung.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayang") dan digabung ke `main`.

## Atap masjid lama (2026-12-28)

Cabang `claude/atap-masjid-lama`, dari `main` (`790f1d8`). Acuan: `docs/RISET-FASAD.md`.

- **Isi atap** yang sebelumnya kosong: hamparan karpet saf melengkung menghadap Ka'bah, lima lubang cahaya, dua blok mesin pendingin, saluran air, empat tiang lampu sorot, dan tembok tepi. Tiga lubang lebih kecil di sisi utara. Letak di sayap Raja Fahd diukur dari satelit.
- **Dihapus**: deret bak ventilasi keliling, karena tidak ada di foto maupun gambar rujukan. Modul `ventilasi` masih ada di `masjid.glb`.
- **Tembok tepi** sebelumnya hanya tabrakan tanpa gambar; sekarang terlihat.
- **Aturan** di `config/atapLama.ts` dan `data/atapLama.ts`; bentuk di `render/haram/atapLamaGeo.ts`. Karpet baru disusun saat pemain naik ke atap, dan selalu menyisakan jalur jalan kaki.
- **Segitiga per layar**, kualitas tinggi, 5 titik kali 8 arah: paling banyak 297.000 (atap dekat kubah, sebelumnya 305.000), di bawah batas 300.000.
- **Uji**: 1.105 test, pemeriksaan tipe dan build lulus; 9 jalan otomatis (`rute-atap-lama.json`, `rute-kubah-atap.json`, `rute-menara.json`); misi interior dan umrah selesai.
- **Belum ada**: jamaah yang salat di hamparan saf atap.
- **Belum diuji**: FPS di laptop dan HP sungguhan; lama jeda saat pertama kali naik ke atap di HP (di komputer uji 0,2 detik).
- **Status**: disetujui pemilik proyek ("Tayangkan") dan digabung ke `main`.

## Kompleks bertingkat di utara, tahap 1: bangunannya (2026-12-28)

Cabang `claude/kompleks-utara`, dari `main` (`0560ec6`). Acuan: `docs/RISET-FASAD.md`.

- **Bangunan**: empat jembatan beratap hijau (bisa dilewati di bawahnya), empat gedung layanan (dua berhelipad), tiga kipas teras berundak dengan enam poros tangga berkubah, dan serambi di tepi belakang. Sebelumnya di sini hanya lantai kosong dan dua gedung sementara dari peta kota.
- **Hanya dilihat**: gedung, teras dan tangganya belum bisa dimasuki.
- **Aturan** di `config/kompleksUtara.ts`, bentuk di `render/haram/kompleksUtaraGeo.ts`. Tanpa berkas model baru, jadi unduhan tidak bertambah selain kodenya. Tidak digambar saat pemain di dalam masjid, di atap masjid lama, atau di pelataran selatan.
- **Segitiga per layar**, kualitas tinggi, 6 titik kali 8 arah: pelataran utara paling banyak 252.000; tertinggi tetap 297.000 di atap dekat kubah. Kompleks ini 99.000 segitiga dan belum punya versi ringan untuk kualitas rendah.
- **Uji**: 1.112 test, pemeriksaan tipe dan build lulus; 23 jalan otomatis (`rute-kompleks-utara.json`, `rute-gerbang-abdullah.json`, `rute-dinding.json`); misi interior dan umrah selesai.
- **Batas dunia** (z −425, x −400) masih memotong sebagian pelataran utara, jadi pemain belum bisa sampai ke semua kaki teras.
- **Belum ada**: dua menara besar di pojok utara, dua belas bangunan tangga ke toilet dan tempat wudu, jamaah di pelataran utara.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek ("Tayangkan tahap 1") dan digabung ke `main`.

## Kompleks utara, tahap 2: isi pelatarannya (2026-12-29)

Cabang `claude/pelataran-utara`, dari `main` (`080ab4e`). Acuan: `docs/RISET-FASAD.md`.

- **Sebelas bangunan toilet** di letaknya di peta, berpapan pria atau wanita. Laporan tahap 1 menyebut dua belas; yang tercatat di peta sebelas.
- **Tiang lampu** 21 buah, dan **jamaah** yang berjalan dari dan ke gerbang, menyusuri lajur di bawah jembatan, ke toilet, atau berdiri di depan teras. Mereka hanya digambar selama pemain di pelataran ini.
- **Batas jalan** dibuka di utara dan barat, jadi semua kaki teras bisa didatangi. Batas barunya di sisi luar kedua jembatan tepi. Test memenuhi pelataran dengan langkah 1 m dan memastikan tidak ada celah keluar.
- **Peta dan navigasi**: tujuan baru "Pelataran utara · depan teras bertingkat" dan dua toilet terdekat dari Gerbang Raja Abdullah. Bingkai peta melebar bila pemain atau tujuannya di utara.
- **Versi ringan** kompleks utara untuk kualitas Rendah dan Sangat ringan: 99.000 menjadi 40.000 segitiga.
- **Segitiga per layar**, 6 titik kali 8 arah, dengan kedua menara: kualitas tinggi paling banyak 290.000 (atap) dan 273.000 (depan Gerbang Raja Abdullah), kualitas rendah 202.000.
- **Uji**: 1.120 test, pemeriksaan tipe dan build lulus; 30 jalan otomatis (`rute-pelataran-utara.json`, `rute-kompleks-utara.json`, `rute-gerbang-abdullah.json`, `rute-dinding.json`); misi interior dan umrah selesai. Tiga rute tahap 1 dipindah karena garis lurusnya sekarang melewati toilet.
- **Dua menara besar** di sisi luar gedung layanan terluar, tinggi 400 m, mengikuti gambar pemilik (F11). Letak dan ukurannya diukur dari gambar itu. **Tidak ada di peta maupun satelit 2019, dan sumber tertulis hanya menghitung 13 menara** (`docs/RISET-MENARA.md`). Terlihat juga dari Mataf, di belakang Ka'bah. Mudah dilepas: `menaraUtara()` di `config/kompleksUtara.ts`. 5.760 segitiga, bentuk ringannya 2.064.
- **Belum ada**: bagian dalam toilet, gedung dan teras.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan dengan kedua menara besar.

## Warna dan lengkung tiga kubah (2026-12-29)

Cabang `claude/warna-tiga-kubah`, dari `main` (`72e8e34`). Acuan: foto udara F3 (2019), `docs/RISET-FASAD.md`.

- **Tiga kubah** atap sayap Raja Fahd: dari merah bata berusuk menjadi tembaga cokelat polos yang agak mengilap. Pita di kakinya putih berbidang hijau tua, garis di bawahnya gelap.
- **Kubah Safa dan Marwah** ikut cokelat, karena di foto yang sama keduanya juga bukan merah.
- **Lengkung leher** tiga kubah: dari 32 menjadi 24, lebih lebar dan lebih pendek, dihitung dari foto itu. Bidang hijau di pitanya 12, satu untuk tiap dua lengkung. Sisi dalamnya tetap 32 menurut Archnet.
- Hanya `fasad_haram.glb` yang berubah; tapak kubah tetap. Skrip: `tools/blender/build_fasad_haram.py` (petak `tembaga` dan `sabuk`).
- **Uji**: 1.120 test dan build lulus; 2 rute di sekitar kubah, misi interior dan umrah selesai.
- **Belum sesuai foto**: kubah Marwah di foto runcing bersegi.
- **Belum diuji**: FPS di laptop dan HP sungguhan. Foto sesudah 2019 belum ditemukan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Kubah Marwah (2026-12-29)

Cabang `claude/kubah-marwah`, dari `main` (`f3448d7`). Acuan: `docs/RISET-FASAD.md`, "Kubah Marwah".

- Kubah bundar di ujung Marwah diganti bangunan segi delapan beratap limas (modul `ms_marwah`, `config/ujungMarwah.ts`): tiga lengkung di tiap sisi, atap tembaga cokelat, pucuk emas. Ukuran, arah dan tingginya dari peta.
- 3.556 segitiga dari dekat, 616 dari jauh. `fasad_haram.glb` 3.049 KB, **mendekati batas 3.072 KB**: modul berikutnya perlu berkas baru.
- **Aturan acuan** dari pemilik proyek dicatat: yang sudah ada mengikuti aslinya, yang belum ada mengikuti F11. Daftar kekurangan kompleks utara terhadap F11 ada di berkas riset.
- **Uji**: 1.122 test, pemeriksaan tipe dan build lulus; 2 rute atap, misi interior dan umrah selesai.
- **Berbeda dari aslinya**: letaknya ±16 m lebih ke selatan, karena bangunan Mas'a di permainan lebih pendek di utara. Sisi dalam kubah belum ada.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Rincian kompleks utara menurut gambar rencana (2026-12-29)

Cabang `claude/rincian-utara`, dari `main` (`b215976`). Acuan: `docs/RISET-FASAD.md`, "Aturan acuan".

- **Teras**: muka tiap undakan sekarang berselang blok menjorok 3,2 m, celah bergapura, dan bidang mundur, dengan lubang cahaya berbibir putih di depan blok (`susunanBaris`).
- **Halaman bertangga** di tengah kipas tengah, tiga undakan tangga selebar halaman, dan gapura besar di serambi belakang.
- **Dinding rumah sakit** di lantai dasar kipas tengah, berpanel ukir dan berpapan nama; dinding berlengkung buta di kedua kipas samping. Keduanya padat.
- **Dinding belakang**: deret lengkung besar berkaca biru, dinding polos, lalu serambi; kedua ujung serambi berjendela hijau.
- **Sayap belakang** dua gedung layanan terluar, di utara menara besar.
- **Segitiga kompleks**: 101.000 (sebelumnya 99.000), versi ringan 41.000. Per layar, 6 titik kali 8 arah: paling banyak 289.000 (tinggi, atap) dan 202.000 (rendah).
- **Uji**: 1.125 test, pemeriksaan tipe dan build lulus; 30 jalan otomatis, misi interior dan umrah selesai.
- **Belum ada**: belokan gedung terluar ke sisi dalam, bagian dalam semua gedung dan teras. **Semua tinggi masih perkiraan.**
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Belokan gedung terluar kompleks utara (2026-12-29)

Cabang `claude/belokan-gedung`, dari `main` (`480ea4e`). Acuan: F11, `docs/RISET-FASAD.md`, "Aturan acuan".

- Kedua gedung layanan terluar sekarang berbelok ke arah dalam di belakang lehernya: blok melintang berjendela hijau yang menghadap teras, lalu lengan sempit sampai tepi belakang (`BELOKAN`). Teras di sampingnya memendek dan memakai susunan sempit.
- Kedua sisinya tidak setangkup, seperti di F11: di timur blok setinggi gedung yang melebar ke luar, di barat bangunan beratap rendah. Tahap sebelumnya memasang sayap yang sama di kedua sisi; itu keliru dan sudah dibetulkan.
- **Segitiga kompleks**: 99.000, versi ringan 39.000. Per layar, 6 titik kali 8 arah: paling banyak 289.000 (tinggi) dan 211.000 (rendah), keduanya di atap.
- **Uji**: 1.126 test, pemeriksaan tipe dan build lulus; 30 jalan otomatis, misi interior dan umrah selesai.
- **Belum ada**: bagian dalam semua gedung dan teras. Semua tinggi masih perkiraan.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Masjid Nabawi: dinding, gerbang dan menara luar (2026-12-29)

Cabang `claude/nabawi-luar`, dari `main` (`126e3ab`). Acuan: sepuluh gambar kiriman pemilik proyek, `docs/ARSITEKTUR-NABAWI.md`, langkah 5.

- **Berkas baru** `nabawi_luar.glb` (1,0 MB, `tools/blender/build_nabawi_luar.py`); `nabawi.glb` turun dari 1,2 menjadi 0,8 MB karena modul lamanya dipindah.
- **Dinding** perluasan dan dinding Utsmani sekarang berbeda, seperti aslinya. **Gerbang besar** berserambi lengkung belang, tiang berpasangan dan kanopi hijau. **Menara** empat bentuk: perluasan kedua, perluasan pertama, tenggara (zigzag merah), barat daya (puncak hijau).
- **Lengkung dibetulkan** atas permintaan pemilik proyek: lancip dua pusat (sebelumnya hampir setengah lingkaran), kisi di atas pintu setinggi 2,75 m mengisi lengkungnya, biru lebih pucat, ceruk menara pintu bertumpu di dua undak tatakan. Lengkung di dalam ruang salat belum diubah.
- **Nomor pintu** angka emas Latin dan Arab di sembilan gerbang besar (`gateNumbers`).
- **Malam**: dinding dan menara disorot lampu putih hangat.
- Tiang serambi padat (`porchPairs`); letak dan ukuran pintu tidak berubah.
- **Beban di dalam ruang salat diringankan**: di `main` sampai 376.000 segitiga per layar (batas 300.000), sekarang paling banyak 297.000. Jarak detail interior diperpendek dan bola lampu jalan disederhanakan.
- **Segitiga per layar**, 8 titik kali 8 arah, kualitas tinggi: paling banyak 297.000 (di dekat pintu bangunan lama), di luar 265.000.
- **Uji**: 1.127 test, pemeriksaan tipe dan build lulus; misi `nabawi` dan `madinah` selesai di Chrome.
- **Belum ada**: lantai pelataran abu-abu bermotif, warna payung, pagar hijau, bangunan layanan, atap marmer dan kubah gesernya, jendela di bawah kubah geser, anak tangga gerbang. Bukaan pintu Utsmani masih lebih lebar daripada aslinya. Ukuran hiasan perkiraan.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Masjid Nabawi: pelataran, payung, pagar dan bangunan layanan (2026-12-29)

Cabang `claude/nabawi-pelataran`, dari `main` (`31e72f9`). Acuan: gambar kiriman pemilik proyek, `docs/ARSITEKTUR-NABAWI.md`, langkah 6.

- **Lantai**: granit abu-abu berpetak dengan motif merah, hitam dan biru; marmer putih di sekeliling bangunan (`pelataran.ts`, `PlazaFloor.tsx`). Sudut petaknya tepat di tiang payung.
- **Payung** digambar ulang, terbuka dan terlipat; dua belas payung halaman dalam bertiang marmer putih.
- **Pagar** hijau tua dengan pilar granit membulat; **bangunan layanan** granit abu-abu bergapura putih. Letak, ukuran tapak dan tabrakannya tidak berubah.
- Modul-modul ini pindah dari `nabawi.glb` (0,7 MB) ke `nabawi_luar.glb` (1,3 MB).
- **Segitiga per layar**: kualitas tinggi paling banyak 298.000 (dekat pintu bangunan lama), di luar 277.000 atau kurang; kualitas rendah 182.000.
- **Uji**: 1.129 test, pemeriksaan tipe dan build lulus; misi `nabawi` dan `madinah` selesai di Chrome.
- **Belum ada**: atap marmer dan hiasan kubah geser, kubah timah atap Utsmani, jendela di bawah kubah geser, anak tangga gerbang. Saat membuka dan menutup, payung masih digambar sebagai kanopi yang mengecil, bukan lengan yang melipat.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Masjid Nabawi: atap dan sisi Utsmani (2026-12-29)

Cabang `claude/nabawi-atap`, bertumpuk di atas `claude/nabawi-pelataran` yang belum ditayangkan. Target pemilik proyek: kemiripan 95 persen.

- Rinciannya di `docs/ARSITEKTUR-NABAWI.md`, langkah 7. **Nilai kemiripan sekarang 70 persen** (penilaian mata, `docs/KEMIRIPAN-NABAWI.md`); bagian luar 76, ruang dalam 40.
- Benda di atas atap tidak digambar selagi kamera berada di bawah atap.
- **Segitiga per layar**, 11 titik kali 8 arah, kualitas tinggi: paling banyak 280.000. Kualitas rendah tidak diukur ulang di tahap ini.
- **Uji**: 1.131 test, pemeriksaan tipe dan build lulus; misi `nabawi` dan `madinah` selesai di Chrome.
- **Belum ada**: semua ciri bernilai 0 dan 0,5 di `docs/KEMIRIPAN-NABAWI.md`.
- **Belum diuji**: FPS di laptop dan HP sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Masjid Nabawi: ruang dalam mengikuti gambar (2026-12-29)

Cabang `claude/nabawi-dalam-mirip`. Rincian: `docs/ARSITEKTUR-NABAWI.md` langkah 8; nilai kemiripan: `docs/KEMIRIPAN-NABAWI.md`.

- Tiang, lengkung, plafon, lampu gantung dan ruang kubah geser perluasan digambar ulang; `nd_dinding` melapisi dinding dalamnya. `baca_rhino` menerima `pakai` untuk menyaring permukaan.
- Bahan baru `jendela`: terang siang, redup malam (`useNabawiDalamLight`).
- Atlas `nabawi_dalam` menjadi 1024 × 1536; berkasnya 1,74 MB, tetap diunduh hanya di dekat masjid.
- FPS di perangkat asli: belum diuji.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Masjid Nabawi: kelengkapan luar dari NURBS (2026-12-29)

Cabang `claude/nabawi-luar-nurbs`, bertumpuk di atas `claude/nabawi-dalam-mirip`. Rincian: `docs/ARSITEKTUR-NABAWI.md` langkah 9.

- FPS di perangkat asli: belum diuji.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Masjid Nabawi: pintu agung, warna motif kubah, dan perbaikan gerbang (2026-12-29)

Cabang `claude/nabawi-pintu`. Rincian: `docs/ARSITEKTUR-NABAWI.md` langkah 10.

- **Cacat yang sempat tayang**: di `pelipit`, variabel `c` tertimpa sehingga bibir atap gerbang menjadi blok putih penutup bukaan pada jarak dekat. `nabawiMuka.test.ts` gagal pada berkas lama dan lulus pada yang baru.
- **Segitiga per layar** (11 titik, 8 arah): paling banyak 294.000 di kualitas tinggi dan 190.000 di kualitas rendah.
- **Uji**: 1.140 test, pemeriksaan tipe dan build lulus; misi `nabawi` dan `madinah` selesai di Chrome.
- FPS di perangkat asli: belum diuji.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Suara adzan pada waktu shalat (2026-12-29)

Cabang `claude/adzan`, bertumpuk di atas `claude/nabawi-pintu`. Permintaan pemilik proyek; mengganti batasan lama "tidak ada azan".

- **Waktu** (`logic/adzan.ts`): dihitung di perangkat dengan ketentuan Umm al-Qura untuk letak Makkah dan Madinah. Ini perkiraan, bukan jadwal resmi, dan layarnya mengatakan itu. `?jam=12.24` menguji satu waktu.
- **Tempat**: kawasan Masjidil Haram dan kota Madinah, di mode yang mengikuti jam Arab Saudi. Tidak di dalam gedung, kendaraan, haji, dan cerita hari pertama.
- **Suara** (`ui/Adzan.tsx`): diunduh saat adzan diputar, jadi tidak menambah muatan awal. Pembimbing suara diam selama adzan. Berhenti sementara saat dijeda. Rekaman dan lisensinya di `docs/LISENSI-ASET.md`.
- **Layar lafaz** (`data/adzan.ts`): Arab, latin, arti, jawaban, doa sesudahnya, perbedaan pendapat, sumber, dan status belum ditinjau.
- **Pengaturan**: volume, contoh suara, dan waktu adzan berikutnya, di menu utama dan layar jeda.
- **Tidak berubah**: jamaah NPC tidak berkumpul atau shalat berjamaah saat adzan. Tanpa internet suaranya tidak terdengar; lafaznya tetap bisa dibaca.
- **Belum diuji**: suara di HP dan speaker sungguhan.
- **Status**: disetujui pemilik proyek 2026-12-29, ditayangkan.

## Alamat baru: simulator.kloterin.id (2026-12-29)

Cabang `claude/alamat-simulator`. Permintaan pemilik proyek.

- Alamat di sertifikat, halaman spesifikasi, dan teks yang dibagikan diganti.
- Alamat lama berpindah sendiri ke alamat baru dan membawa progres satu kali. Progres yang sudah ada di alamat baru tidak ditimpa. Tanpa sinyal, permainan tetap terbuka di alamat lama.
- Ikon yang sudah dipasang di HP masih menunjuk alamat lama; perlu dipasang ulang dari alamat baru supaya tampil sebagai aplikasi.
- **Belum diuji**: HP sungguhan.

## Raudhah menurut gambar pemilik proyek (2026-12-29)

**Disetujui dan ditayangkan 2026-12-30** (PR 36). Rincian dan daftar yang belum dibuat: `docs/ARSITEKTUR-NABAWI.md` langkah 11.

- Atlas `nabawi_dalam` tidak membesar (empat petak baru di ruang kosongnya); berkasnya 1,81 MB.
- **Segitiga per layar** di empat titik sekitar Raudhah, 8 arah: paling banyak 280.000 di kualitas tinggi dan 171.000 di kualitas rendah, di lima titik (sebelum diringankan 332.000).
- **Uji**: 1.155 test, pemeriksaan tipe dan build lulus; misi `nabawi` dan `madinah` selesai di Chrome.
- Teks langkah misi Raudhah menjadi "karpet hijau muda"; jumlah dan urutan langkah tidak berubah.
- FPS di perangkat asli: belum diuji.
- **Status**: disetujui dan ditayangkan 2026-12-30 (PR 36).
- **Corak diperhalus (2026-12-30)**: atlas kedua, dinding barat dan timur, pintu kayu dan jam, jendela kaca warna. Kemiripan 76 persen menurut penilaian sendiri (`docs/KEMIRIPAN-RAUDHAH.md`).
- **Pemeriksaan putaran ini**: 1.165 test lulus; misi Nabawi dan Madinah selesai; paling banyak 287.000 segitiga di kualitas tinggi dan 176.000 di kualitas rendah (lima titik, 8 arah). Peladen uji `layani.py` mengenal alamat `/app`. FPS di HP sungguhan **belum diuji**.

## Halaman pembuka (2026-12-29)

Cabang `claude/halaman-pembuka`. Permintaan pemilik proyek: pengalaman seperti simulator lain yang dijadikan contoh. Yang diambil hanya gagasan adanya halaman pembuka; kode, gambar, dan teksnya buatan sendiri.

- **Siapa yang melihat** (`logic/beranda.ts`): hanya yang belum punya simpanan di perangkat itu. Pemain lama, aplikasi terpasang, pindahan dari alamat lama, dan tautan alat uji langsung ke permainan. `?beranda=1` atau menu "Tentang simulator ini" membukanya lagi.
- **Satu putaran** (`ui/beranda/Putaran.tsx`): 72 gambar dari dunia 3D sendiri, berlawanan arah jarum jam dari Hajar Aswad, bergerak mengikuti gulir. Bukan 3D langsung, supaya ringan di HP. Bila gerak dikurangi atau hemat data menyala, hanya lima gambar yang dimuat.
- **Isi lain** (`data/beranda.ts`): urutan umrah beserta doa dari buku doa (sumber dan label belum ditinjau ikut tampil), tujuh waktu, tempat di Madinah dan Masyair, cara belajar, spesifikasi HP, tanya jawab.
- **Muatan**: putaran penuh 2,8 MB di HP dan 5,1 MB di layar lebar, dimuat bertahap. Dunia 3D baru diunduh sesudah tombol ditekan. Gambarnya tidak ikut disimpan untuk mode tanpa sinyal. Buat ulang: `tools/beranda/README.md`.
- **Uji**: 1.159 test, pemeriksaan tipe, dan build lulus. Di Chrome: ukuran 360×640, 412×870, 870×412, dan 1440×900 tanpa geser samping; jalur pengunjung baru, pemain lama, jelajah, alat uji, pindahan alamat, dan gerak dikurangi. Misi `umrah` otomatis selesai.
- **Belum ada**: kerumunan sangat padat di Mataf, bahasa Inggris.
- **Belum diuji**: HP sungguhan, Safari, FPS gulir di perangkat asli.
- **Status**: disetujui pemilik proyek 2026-12-30 WIB, ditayangkan lewat PR #37.

## Halaman pembuka versi 2 (2026-12-30 WIB)

Cabang `claude/halaman-pembuka-2`. Pemilik proyek menilai versi 1 "masih kurang profesional", memilih halaman pembuka untuk dinaikkan mutunya, dan meminta animasinya dibuat dengan Remotion.

- **Gambar**: dunia 3D simulator dipindahkan ke Blender dan dirender dengan cahaya yang dihitung penuh, 4.200 tokoh tanpa wajah di Mataf. Layar HP mendapat potongan tegaknya sendiri. Cara membuat ulang: `tools/beranda/README.md`.
- **Film pembuka** (`video/src/Halaman.tsx`): dirangkai Remotion lalu disimpan sebagai video, bukan Remotion Player, supaya HP tidak menggambar tiap bingkai sendiri. Berulang tanpa sambungan terlihat; ada tombol berhenti; berhenti sendiri saat tidak terlihat.
- **Gerak** (`ui/beranda/`): film mengecil menjadi satu lingkaran berisi mataf dari atas, kalimat menyala kata demi kata, satu putaran tawaf 48 gambar, tujuh waktu yang bisa dipilih, lima langkah umrah yang menumpuk, dan tempat lain yang bergeser ke samping. Hitungannya di `logic/beranda.ts`. Semuanya buatan sendiri; dari situs contoh hanya diamati geraknya lewat peramban biasa.
- **Kejujuran gambar**: halaman menyebut bahwa foto dirender dari model yang sama dengan cahaya dan jamaah lebih banyak, dan menampilkan layar permainan yang sebenarnya untuk HP dan laptop.
- **Kaligrafi**: tetap pola geometris bertanda "perlu aset kaligrafi".
- **Gerak dikurangi atau hemat data**: film tidak dimuat, putaran memakai lima gambar, dan bagian yang menempel dibuat diam.
- **Muatan terukur**: saat dibuka 3,4 MB di layar HP dan 4,4 MB di layar lebar (film 2,6 dan 3,6 MB); digulir sampai bawah 6,7 dan 10,1 MB, bertahap.
- **Uji**: 1.161 test, pemeriksaan tipe, dan build lulus. Diperiksa di Chrome pada 360x640, 412x870, 870x412, dan 1440x900: tanpa geser samping dan tanpa galat. Alur pengunjung baru, pemain lama, jelajah, tautan alat, dan pindah alamat berjalan; misi `umrah` otomatis selesai.
- **Belum diuji**: HP sungguhan, Safari, dan kelancaran (FPS) film serta guliran di perangkat asli.
- **Status**: disetujui pemilik 2026-12-30 WIB dan ditayangkan (PR 38).

## Halaman pembuka menjadi halaman utama (2026-12-30)

Cabang `claude/pembuka-halaman-utama`. Permintaan pemilik proyek: simulator.kloterin.id menampilkan halaman pembuka, dan permainan mulai di simulator.kloterin.id/app.

- **Halaman pembuka** (`app/page.tsx`): untuk semua orang, juga pemain lama dan pindahan dari alamat lama. Pemain lama menekan "Buka simulator", lalu "Lanjutkan". `?beranda=1` tetap berlaku untuk tautan yang sudah beredar.
- **Permainan** (`app/app/page.tsx`): di `/app`. Pilihan di halaman pembuka dibawa lewat `?mulai=`. Simpanan pemain tidak berubah karena alamat situsnya sama.
- **Ikon aplikasi** (`start_url`) dan tombol "Buka lagi" sesudah galat menuju `/app`. Ikon yang sudah terpasang baru ikut sesudah peramban memperbarui manifestnya.
- **Tautan alat uji** di alamat utama diteruskan ke `/app`.
- **Tanpa sinyal**: kedua halaman disimpan (`tools/pwa/sw.js`).
- **Uji**: 1.162 test, pemeriksaan tipe, dan build lulus. Di Chrome terhadap hasil build: pemain baru, pemain lama (tawaf putaran ke-3 tetap), jelajah, muat ulang, tombol kembali, `#pindah=`, tautan alat uji, dan tanpa sinyal.
- **Belum diuji**: HP sungguhan dan Safari.
- **Status**: menunggu persetujuan pemilik proyek.

### Catatan di kaki halaman dihapus (2026-12-30)

Permintaan pemilik proyek. Kredit peta OpenStreetMap wajib menurut lisensinya (ODbL), jadi dipindahkan ke tanya jawab "Dari mana denah dan gambarnya?". Keterangan bukan pengganti manasik dan belum ditinjau tetap ada di tanya jawab yang sama dan di menu permainan; dijaga oleh test.

## Film pembuka bab (2026-12-30)

Cabang `claude/film-bab`. Permintaan pemilik proyek: "Buat film pembuka bab".

- **Isi**: delapan bab perjalanan masing-masing mendapat film sekitar 7 detik, dua adegan yang bergerak, tanpa suara dan tanpa teks. Dirender Blender dari model simulator sendiri, dirangkai Remotion (`video/src/Bab.tsx`), dan disimpan sebagai video. Cara membuat ulang: `tools/bab/README.md`.
- **Layar bab** (`ui/FilmBab.tsx`, layar `film` di store): film berputar di belakang nomor, judul, dan ringkasan bab, sementara dunianya dimuat di baliknya. "Mulai bab ini" langsung bisa ditekan, jadi tidak ada yang wajib ditonton. Dibuka dari daftar bab dan dari tombol lanjut sesudah satu bab selesai (`bukaBab`); uji main otomatis tetap memakai `startChapter`.
- **Hemat data atau gerak dikurangi**: hanya gambar diam. Film gagal dimuat atau tanpa sinyal: judul dan tombolnya tetap ada.
- **Muatan**: 0,3 sampai 1,0 MB per film, hanya film bab yang dibuka; tidak ikut disimpan untuk mode tanpa sinyal.
- **Kaligrafi**: pola tanpa huruf atau bertanda "perlu aset kaligrafi", seperti di permainan. Tokohnya tanpa wajah.
- **Uji**: test, pemeriksaan tipe, dan build lulus; `tools/browser-test/haram/film.js` 13 dari 13 lulus di 360 × 640, 412 × 870, 800 × 360, dan 1280 × 720. Alat uji baru: `?film=2`.
- **Kekurangan**: jamaah yang lewat dekat kamera sedikit berbayang; bus dan bandara tampak sepi. **Belum diuji**: HP sungguhan, Safari, dan kelancaran film di perangkat asli.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB (PR 41).

## Meringankan permainan di HP (2026-12-30)

Cabang `claude/ringankan`. Yang dikurangi hanya kerja sia-sia; bentuk, jumlah benda, dan kualitas gambar tidak diubah.

- **Dunia tidak lagi disusun ulang saat berjalan**: posisi pemain dicatat 4 kali per detik, dan setiap kali itu seluruh dunia 3D disusun ulang oleh React. Sekarang `GameCanvas` memakai `memo`, dan `Game.tsx` hanya mengikuti posisi saat uji otomatis.
- **Tabrakan** (`render/HematTabrakan.tsx`, aturannya `logic/tabrakan.ts`): peta sinar untuk kamera disusun ulang hanya bila jumlah bendanya berubah atau sudah 0,25 detik, bukan pada setiap gambar. Sekitar 8.000 penanda tabrakan yang tak terlihat tidak lagi dihitung posisinya.
- **Benda diam** (`InstLod` dan pembungkus sembunyi-tampil) tidak lagi dihitung ulang letaknya pada setiap gambar.
- **Unduhan**: Ka'bah, Mas'a, dan Masjidil Haram diunduh saat kawasannya digambar, bukan di semua tempat. Quba tidak lagi mengunduh ruang dalam Masjid Nabawi.

Diukur dengan `tools/browser-test/haram/ukur.js` (kualitas Ringan, 412 × 870, Chrome tanpa kartu grafis). Unduhan dihitung dari halaman dibuka sampai tempatnya tampil, dan sebagian gambar terhitung dua kali.

| Tempat | Unduhan MB: dulu | kini | Kerja skrip ms per gambar: dulu | kini |
|---|---|---|---|---|
| Mataf | 13,2 | 13,0 | 44,0 | 11,6 |
| Mas'a | 13,0 | 13,0 | 38,3 | 9,9 |
| Pelataran Haram | 12,0 | 12,0 | 47,3 | 15,9 |
| Pelataran Nabawi | 9,6 | 6,9 | 18,5 | 6,9 |
| Raudhah | 9,8 | 6,6 | 23,5 | 11,2 |
| Quba | 10,6 | 7,8 | 20,7 | 11,6 |
| Hotel Makkah | 12,5 | 12,6 | 43,0 | 18,1 |
| Bandara | 5,9 | 3,0 | 3,1 | 3,6 |

- **FPS di mesin uji yang sama** (640 × 420, Sangat ringan): pelataran Haram 13 menjadi 21, serambi 13 menjadi 19. Angka ini hanya untuk membandingkan, bukan FPS HP.
- **Uji**: 1.174 test, pemeriksaan tipe, dan build lulus. Misi `nabawi`, `madinah`, dan `umrah` otomatis selesai. Foto sebelum dan sesudah di sembilan tempat sama.
- **Kekurangan**: muatan kawasan Haram tetap sekitar 12 sampai 13 MB. Layar kosong sekejap saat kualitas turun sendiri, sama seperti sebelumnya. **Belum diuji**: FPS di HP sungguhan.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB (PR 42).

## Raudhah putaran ketiga (2026-12-30)

Cabang `claude/raudhah-95`. Permintaan pemilik proyek: "lanjutkan Raudhah sampai 95 persen".

- **Isi**: kedua belas ciri yang masih setengah nilai dikerjakan; rinciannya di `docs/ARSITEKTUR-NABAWI.md` langkah 11, "Putaran ketiga".
- **Nilai**: 91 persen, sementara (`docs/KEMIRIPAN-RAUDHAH.md`). Dinilai dari catatan, karena gambar acuannya tidak tersimpan di proyek. Tiga ciri menunggu dicocokkan pemilik; kaligrafi menunggu berkasnya.
- **Papan nama** Mihrab Nabawi dan Utsmani pindah ke tiang sebelahnya.
- **Berkas**: `nabawi_dalam.glb` 1,78 MB (sebelumnya 1,93 MB).
- **Segitiga per layar** (6 titik, 8 arah): paling banyak 283.000 di kualitas tinggi dan 174.000 di kualitas rendah (3 titik). Jarak model rinci tiang, balok, kubah, lengkung dan lampu Utsmani dipendekkan, karena sebelumnya 298.000.
- **Uji**: 1.175 test, pemeriksaan tipe dan build lulus di atas `main` terbaru; misi `nabawi` dan `madinah` selesai di Chrome.
- **Belum diuji**: HP sungguhan, Safari, dan FPS di perangkat asli.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB.

## Masjidil Haram menurut gambar pemilik: dinding Mataf (2026-12-30)

Cabang `claude/haram-mataf`, dari `main` (`c8dcb33`). Permintaan pemilik proyek: lanjutkan Masjidil Haram menurut gambar kirimannya (F12, 45 gambar). Hasil membandingkan 16 sudut ada di `docs/KEMIRIPAN-HARAM.md`: 46 persen sebelum tahap ini, 57 persen sesudahnya. Bagian yang paling terlihat berbeda dikerjakan lebih dulu.

- **Isi lengkung** (`config/dindingMataf.ts`, `render/haram/dindingMatafGeo.ts`): sepasang lengkung berpagar di lantai dasar, empat jendela di atasnya, dinding kerawang di antaranya. Awal lengkung besarnya dinaikkan supaya keempat jendela muat.
- **Atap menjorok** 3,6 m dengan kotak kerawang, pagar tipis, dan tiang lampu. Teras lantai atas ikut melebar sampai pagar barunya (`tepiTeras`, `Upper.tsx`). Pagar berbola lampu yang lama di tepi teras dihapus.
- **Kerawang** (`matafScreenTexture`): satu gambar yang dibuat sendiri dari lingkaran dan garis, tanpa tulisan dan tanpa berkas baru untuk diunduh.
- **Segitiga per layar** (6 titik, 8 arah): paling banyak 275.000 di kualitas tinggi dan 167.000 di kualitas rendah (3 titik). Satu arah di Mataf selatan tidak terbaca.
- **Uji**: 1.176 test, pemeriksaan tipe dan build lulus di atas `main` terbaru; 18 uji jalan di tepi Mataf dan 4 di teras yang menjorok lulus di Chrome (`rute-dinding-mataf.json`); misi `umrah` selesai. Uji jalan di tepi Mataf dijalankan sebelum perbaikan pagar teras.
- **Belum diuji**: HP dan laptop sungguhan, Safari.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB.

## Bandara dan bus lebih ramai (2026-12-31 WIB)

Cabang `claude/ramai-bandara-bus`. Permintaan pemilik proyek: bandara dan bus tidak lagi tampak sepi, di permainan dan di film pembuka bab 1 dan 5.

- **Bandara** (`data/bandaraJamaah.ts`, `render/transit/Penumpang.tsx`): antrean imigrasi dengan tali pembatas, orang menunggu koper di sekeliling sabuk, penjemput, rombongan mengelilingi bendera pembimbing, yang duduk di bangku, pembeli kartu SIM, dan antrean naik dua bus. Sampai 120 orang diam dan 27 orang berjalan menyeret koper; di HP 72 dan 17. Sabuk membawa 18 koper.
- **Orang berjalan** berhenti di ujung jalurnya dan kembali ke awal hanya saat tidak terlihat (`logic/bandara.ts`).
- **Bus**: 25 penumpang di 15 bangku selain bangku pemain; sebangku selalu sesama jenis kelamin. Di luar jendela ada kendaraan lain, pagar jalan, dan pohon kurma. Di bus dari Jeddah sebagian besar pria berihram, di Madinah berbusana perjalanan.
- **Dijaga test**: tidak ada orang atau koper di jalan pemain menurut langkah misinya, di dalam benda, atau bertumpuk.
- **Beban**: semua orang tanpa nama digambar sebagai satu kerumunan, jadi panggilan gambar di aula imigrasi turun dari 360 menjadi 177. Segitiga terbanyak 188 ribu per layar (kualitas Tinggi; batasnya 300 ribu), di HP sekitar 80 ribu.
- **Film bab 1 dan 5** dirender ulang dengan penumpang yang letaknya sama; bus melaju pelan. Folder film menjadi `v2`.
- **Uji**: 1.184 test, pemeriksaan tipe, dan build lulus di atas `main` terbaru; misi tiba di Madinah, tiba di Jeddah, `nabawi`, dan `umrah` otomatis selesai.
- **Kekurangan**: orang tanpa nama bisa ditembus pemain, seperti kerumunan di tempat lain; antreannya tidak maju. Bus bab 5 di permainan tetap hanya berisi rombongan bernama. Tata letaknya interpretatif, bukan denah bandara asli. **Belum diuji**: FPS di HP sungguhan.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB (PR 43).

## Stasiun dan kereta cepat lebih ramai (2026-12-31 WIB)

Cabang `claude/ramai-stasiun`. Lanjutan dari bandara dan bus: stasiun Makkah, stasiun Madinah, dan gerbongnya tadinya hampir kosong dan berdinding polos.

- **Orang** (`data/stasiunJamaah.ts`): antrean loket dan gerbang tiket, yang duduk di ruang tunggu, rombongan di sekitar pemimpinnya, yang mengobrol, pembeli di gerai, penunggu di dua peron, dan yang baru tiba. Sampai 128 orang diam dan 27 berjalan; di HP 72 dan 17. Petugas ada di loket, gerbang, peron, dan gerai. Penggambarnya dipakai bersama bandara (`render/transit/Penumpang.tsx`).
- **Gerbong**: 42 penumpang; bangku pemain kosong dan sebangku selalu sesama jenis kelamin. Bangkunya memakai model bangku bus, ada rak berisi tas, dan pohon kurma di luar jendela.
- **Bangunan** (`render/transit/Station.tsx`): dinding kaca, bangku, loket, gerai kafe dan oleh-oleh, dan pot tanaman dari model yang sudah ada, jadi tidak ada berkas baru yang diunduh. Badan kereta berhidung lancip dibuat sendiri (`keretaGeo.ts`), bukan tiruan kereta asli. Aula tetap terang pada malam hari.
- **Dijaga test**: jalan berangkat dan jalan tiba bebas dari orang, koper, dan benda; tidak ada yang bertumpuk atau berjalan menembus benda.
- **Beban**: segitiga terbanyak yang terukur 218 ribu per layar (kualitas Tinggi; batasnya 300 ribu), di HP sekitar 78 ribu.
- **Uji**: 1.230 test, pemeriksaan tipe, dan build lulus di atas `main` terbaru; misi `kereta`, `medinah`, `quba`, `nabawi`, dan `umrah` otomatis selesai.
- **Kekurangan**: orang tanpa nama bisa ditembus pemain, dan antreannya tidak maju. Tata letak stasiun dan bentuk kereta rekaan. **Belum diuji**: FPS di HP sungguhan.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB (PR 44).

## Masjidil Haram per lantai, 5: atap (2027-01-02 WIB)

Cabang `claude/haram-atap` (PR 52), disetujui pemilik dan ditayangkan 2027-01-02 WIB. Tahap terakhir dari lima. Nilai di `docs/KEMIRIPAN-HARAM.md` naik dari 90 menjadi 91 persen (sementara). Bentuknya mengikuti gambar F11; semua ukuran perkiraan.

- **Puncak keempat gerbang besar** (`config/puncakGerbang.ts`, `render/haram/puncakGerbangGeo.ts`, `puncakGerbangTex.ts`): pelataran berubin krem di antara kedua menara, dikelilingi pagar putih berukir dengan kuncup di tiap tiangnya. Sisi ke arah atap berupa badan marmer dengan jendela kisi dan pintu kayu; sebelumnya tembok polos. Pelatarannya tidak bisa dinaiki.
- **Balkon semua menara**: dinding ubin cokelat muda, pintu kayu, pagar beroset, tiang marmer biru, dan lisplang beralur. Atap balkonnya tetap krem menurut foto; di gambar pemilik hijau (**keputusan pemilik 2027-01-02: tetap krem**).
- **Atap**: pagar biru berpuncak bundar di tepi atas Mataf, empat blok polos, dan dua cungkup bertiang (`config/atapLama.ts` `POLOS`). Karpet saf otomatis menyesuaikan.
- **Jamaah duduk** di karpet saf (`data/jamaahAtap.ts`): 12, 30, 60, atau 96 orang dalam enam kelompok, tiap kelompok pria semua atau wanita semua. Penghalang lembut sekarang juga berlaku di atap.
- **Aturan**: `puncakGerbang.test.ts` dan `jamaahAtap.test.ts`.
- **Diuji**: semua tes dan build; misi `interior`, `umrah`, dan `mw` selesai otomatis. Segitiga terbanyak di 8 titik atap (8 arah, kualitas tinggi): 267.000; di titik lama lainnya 292.000, dari batas 300.000. Alat ukur `sapu.js` dibetulkan: pemain sekarang benar-benar ditaruh di atap.
- **Penayangan pertama gagal** di Vercel: uji semua jalur NPC melewati batas 30 detik (25 detik di mesin kerja). Pemeriksaannya dipercepat menjadi 13 detik (`data/haramObstacles.ts`: tapak tangga dihitung sekali, kisi pencarian satu langkah); hasilnya sama di 400.000 titik acak, dan batas waktunya tidak diubah.
- **Kekurangan**: ukiran pagar, roset dan kisinya gambar, bukan pahatan; rangka segitiga di bawah balkon masih berupa sarang tawon; lereng batu di sisi puncak gerbang belum ada. **Belum diuji**: FPS di HP sungguhan dan Safari.

## Masjidil Haram per lantai, 4: lantai atas (2027-01-02 WIB)

Cabang `claude/haram-lantai-atas` (PR 51), disetujui pemilik dan ditayangkan 2027-01-02 WIB. Nilai di `docs/KEMIRIPAN-HARAM.md` naik dari 86 menjadi 90 persen (sementara).

- **Deret relung di atas teras** (`config/lantaiAtas.ts`, `render/haram/lantaiAtasGeo.ts`, `lantaiAtasTex.ts`) menurut gambar F11: petak ±3 m berpilaster putih, relung lancip berkerawang krem, jendela kisi di atas panel cokelat, mahkota bergigi, dan marmer biru di puncaknya. Menggantikan lengkung putih-emas; celah langit di sudut cincin tertutup pilar segi delapan. Di gambar hampir semua petak tertutup; di sini tiga petak tengah tiap modul terbuka supaya orang bisa lewat dan Ka'bah terlihat.
- **Ruang salat lantai atas**: dinding dalam dan punggung keempat gerbang berlapis marmer berpanel dengan jendela kerawang dan pita hijau emas, dan tiang bangunan lama berkepala sarang tawon di semua jarak. Hiasan ini **rancangan simulasi**, senada dengan serambi lantai dasar; foto acuannya belum ada.
- **Jamaah duduk** di depan keempat gerbang besar (`data/jamaahAtas.ts`): 16, 32, 72, atau 112 orang menurut kualitas grafis, pria dan wanita terpisah.
- **Teras**: tiang lampu delapan lengan beralas batu, garis saluran gelap, dan pita bibir atap yang lebih pucat. **Pagar lubang tangga** ke Mataf sekarang kaca.
- **Jalur**: titik jalan `pintu_s` dan `lt2_lajur` digeser, dan `pintu_t` ditambahkan, supaya penunjuk jalan dan NPC lewat tegak lurus di petak yang terbuka. Langkah misi tidak berubah.
- **Lebih ringan**: dari ujung sayap Raja Fahd dinding Mataf tidak digambar, karena tertutup lantai (gambar dengan dan tanpa aturan ini sama). Segitiga terbanyak di 15 titik (8 arah, kualitas tinggi): 290.000 dari batas 300.000.
- **Aturan**: `lantaiAtas.test.ts` (petak terbuka sampai ambangnya, tabrakan sama dengan gambar, pintu tidak tertutup, tidak menembus plafon), `jamaahAtas.test.ts`, dan tambahan di `ruangDasar.test.ts`.
- **Diuji**: semua tes dan build; misi `interior`, `umrah`, dan `mw` selesai otomatis.
- **Kekurangan**: relung, kisi jendela dan kerawangnya gambar, bukan pahatan; semua ukuran perkiraan. Di sayap Raja Fahd hanya dindingnya yang berubah. **Belum diuji**: FPS di HP sungguhan dan Safari.

## Masjidil Haram per lantai, 3: mezanin (2027-01-01 WIB)

Cabang `claude/haram-mezanin` (PR 50), disetujui pemilik dan ditayangkan 2027-01-02 WIB. Mezanin tidak ada di gambar acuan pemilik, jadi nilai di `docs/KEMIRIPAN-HARAM.md` tidak berubah (86 persen, sementara).

- **Mezanin Gerbang Raja Fahd** (dua sisi, bawah dan atas; `render/haram/mezaninGeo.ts`, `Mezanin.tsx`): dinding marmer berpanel dengan pita hijau emas, tepi lantai berukir, langit-langit berkotak dengan lampu, tiang segi delapan, daun pintu hijau di Pintu 78 dan 80, garis tepi lantai, dan papan "MEZANIN". Sebelumnya dinding, pelat dan tiangnya polos.
- **Mezanin Pintu 15 Mas'a**: tepi lantai dan langit-langit yang sama, konsol berundak, dan dinding berpanel di petak pintunya.
- **Papan nomor pintu** di sisi dalam dipindah supaya tidak terpotong plafon (78 dan 80) atau tertutup pita (15).
- **Bagian bawah tangga dan eskalator** tidak lagi hitam pada malam hari.
- **Lebih ringan**: benda yang tertutup bangunan tidak digambar (`config/ruangDasar.ts`: muka luar, menara, kompleks utara, lantai Mataf bagi orang di lantai atas dan Mas'a). Segitiga terbanyak di 11 titik (8 arah, kualitas tinggi) turun dari 343.000 menjadi 296.000 (tertinggi dari beberapa kali ukur; batasnya 300.000). Tampilan dengan dan tanpa aturan ini dibandingkan dari 10 titik, 8 arah; gerbang besar dan alas menara tetap digambar (bentuk ringkas) karena menjadi dinding ruang salat atas.
- **Aturan**: `mezanin.test.ts` (pintu dan mulut tangga bebas, tiang sama dengan tabrakannya, tidak menembus plafon, papan nomor utuh) dan tambahan di `ruangDasar.test.ts`.
- **Diuji**: semua tes dan build; misi `interior`, `mw`, dan `umrah` selesai otomatis.
- **Kekurangan**: tidak ditemukan foto mezanin, baik di gambar pemilik maupun di pencarian web. Hiasannya **rancangan simulasi** yang mengikuti serambi gerbang di sebelahnya; letaknya tetap dari peta, dan tingginya perkiraan. Jamaah tidak ditambah di mezanin karena tangga, eskalator dan pintunya semua bermuara di sana. Kursi roda tidak bisa ke mezanin. **Belum diuji**: FPS di HP sungguhan dan Safari.

## Masjidil Haram per lantai, 2: lantai dasar (2027-01-01 WIB)

Cabang `claude/haram-lantai-dasar` (PR 48), disetujui pemilik dan ditayangkan. Nilai di `docs/KEMIRIPAN-HARAM.md` naik dari 79 menjadi 86 persen (sementara).

- **Serambi gerbang besar** (Raja Abdulaziz, Raja Fahd, Umrah, Al-Fath; `render/haram/serambiGerbangGeo.ts`, `serambiGerbangTex.ts`): dinding marmer putih berpanel, tiga pintu hijau berbunga emas yang terbuka ke dalam, kaca kerawang tinggi di atasnya, langit-langit berukir, dan dinding belakang ke arah Mataf dengan tiga bidang hijau tanpa tulisan. Semuanya kulit di depan modul `fs_gerbang`, tanpa berkas baru untuk diunduh. Papan "Keluar" yang menempel di dinding belakang dihapus, karena papan gantung di depannya sudah memuat keterangan yang sama.
- **Jamaah duduk** di kiri dan kanan lorong keempat gerbang (`data/jamaahDasar.ts`): 16, 32, 72, atau 112 orang menurut kualitas grafis, pria dan wanita di sisi yang berbeda. Pemain didorong pelan memutar, tidak menembus mereka.
- **Punggung papan gantung** berhias bintang; sebelumnya hijau polos.
- **Lebih ringan**: dinding lengkung Mataf punya bentuk ringan untuk dilihat dari jauh, dan yang tertutup bangunan tidak digambar bagi orang di ruang salat (`config/ruangDasar.ts`: orang dan lorong di lantai Mataf, menara, muka luar). Segitiga terbanyak di dalam Gerbang Raja Abdulaziz turun dari 349.000 (diukur setelah jamaahnya ditambah) menjadi 251.000. Alat ukurnya `tools/browser-test/haram/rincian.js`.
- **Aturan**: `serambiGerbang.test.ts` (ketiga pintu tetap terbuka, daun pintunya padat, petak gambar tidak bertumpuk), `jamaahDasar.test.ts`, `ruangDasar.test.ts`, dan bentuk jauh di `dindingMataf.test.ts`.
- **Diuji**: semua tes dan build; misi `interior`, `mw`, `umrah`, dan `hari1` selesai otomatis. Segitiga terbanyak di 11 titik lantai dasar dan Mataf (8 arah, kualitas tinggi): 292.000 dari batas 300.000 (dua arah tidak terbaca). Sesudah digabung dengan jamaah yang lebih banyak, di 13 titik paling banyak 269.000.
- **Kekurangan**: gambar F12 tidak tersedia saat tahap ini dikerjakan, jadi serambinya disusun dari catatan tertulis di `docs/KEMIRIPAN-HARAM.md` dan perlu dicocokkan pemilik. Gambar F11 memperlihatkan pintu logam perak dan dinding marmer gelap di tempat yang sama. Ukiran dan kerawangnya gambar, bukan pahatan; ukurannya perkiraan. Basemen sayap Raja Fahd masih bertiang lama. **Belum diuji**: FPS di HP sungguhan.

## Masjidil Haram per lantai, 1: lantai Mataf (2027-01-01 WIB)

Cabang `claude/haram-lantai-mataf`, disetujui pemilik dan ditayangkan 2027-01-01 WIB (PR 47). Tahap pertama dari lima: Masjidil Haram disempurnakan per lantai dari bawah ke atas. Nilai di `docs/KEMIRIPAN-HARAM.md` naik dari 76 menjadi 79 persen.

- **Lorong** (`config/lorongBawah.ts`, `render/haram/lorongBawahGeo.ts`): langit-langit berkotak kerawang dengan lampu dan balok berhias, tiang segi delapan beralas hitam dengan kepala sarang tawon, dan dinding belakang yang selalu digambar. Sebelumnya lorong tampak terbuka ke langit bila dilihat dari seberang Mataf.
- **Jamaah duduk** menghadap Ka'bah dalam delapan kelompok, pria dan wanita terpisah: 16, 28, 60, atau 76 orang menurut kualitas grafis.
- **Serambi Utsmani** berwarna bata jingga. **Kaki Ka'bah** bergaris susunan batu, kecuali di bawah pintu dan di sisi Hijr.
- **Aturan** (`lorongBawah.test.ts`): kotak dan balok hanya di antara tiang sungguhan dan tidak menutup lubang tangga atau lift; jamaah duduk tidak menghalangi jalan, dan pria wanita tidak tercampur; tiang di dalam jari-jari tabrakannya; kepala tiang tidak terpotong balok di tingkat rincian mana pun.
- **Segitiga per layar** (8 titik, 8 arah, kualitas tinggi): paling banyak 294.000 dari batas 300.000. Satu arah di Mataf barat laut tidak terbaca.
- **Diuji**: semua tes dan build; misi `interior`, `mw`, dan `umrah` selesai otomatis pada build terakhir; `journey` selesai sebelum bentuk tiang jauh dan jumlah jamaah duduk disetel terakhir.
- **Kekurangan**: basemen di bawah sayap Raja Fahd masih bertiang lama; letak tangga di belakang serambi Utsmani berbeda dari gambar; semua ukuran perkiraan dari gambar. **Belum diuji**: FPS di HP sungguhan.

## Masjid Nabawi: tangga gerbang dan ruang lega (2027-01-01 WIB)

Cabang `claude/nabawi-tangga-tiang`, disetujui pemilik dan ditayangkan 2027-01-01 WIB (PR 46). Rinciannya di `docs/ARSITEKTUR-NABAWI.md`, langkah 12.

- **Tangga granit** tiga anak tangga di depan 21 pintu, dan jalur landai berpagar emas di 9 gerbang besar. Lantai masjid ikut naik 0,45 m.
- **Ruang lega** berlampu besar di sembilan tempat, dengan empat tiang berkelompok di sudutnya dan di sudut dua halaman dalam.
- **Aturan** (`nabawiTangga.test.ts`): tiap pintu naik tepat tiga anak tangga, tangga tidak menimpa payung, pagar atau menara, landainya 1 banding 12, dan ruang lega bebas tiang.
- **Diuji**: semua tes dan build; misi `nabawi`, `madinah`, `medinah`, `tl`, dan `journey` selesai otomatis. Segitiga terbanyak pada foto uji 212 ribu.
- **Kekurangan**: ruang dalam dan halaman masih sepi jamaah. **Belum diuji**: FPS di HP sungguhan.

## Lobi hotel lebih ramai (2026-12-31 WIB)

Cabang `claude/ramai-lobi-hotel`, disetujui pemilik dan ditayangkan 2027-01-01 WIB (PR 45). Lanjutan dari bandara dan stasiun: lobi hotel Makkah hanya berisi beberapa orang, dan lobi hotel Madinah hampir kosong.

- **Orang** (`data/lobiJamaah.ts`): antre check-in, duduk di sofa, makan di restoran, menunggu lift, rombongan lain bersama pemimpinnya, mengobrol, menitipkan koper, dan yang berjalan dari pintu ke lift. Makkah sampai 54 orang diam dan 12 berjalan; Madinah sampai 70 dan 15.
- **Perabot**: Madinah kini punya delapan tiang, 14 sofa, permadani, lampu plafon, tiga resepsionis, dan lift kedua. Makkah mendapat enam meja makan dan sofa tambahan. Dinding kedua lobi memakai panel kayu, tidak lagi bertekstur batu.
- **Aturan** (`lobiJamaah.test.ts`): jalan pemain bebas minimal 1,15 m, tidak ada yang bertumpuk atau di dalam perabot, tempat rombongan beridentitas dan jalan mereka ke pintu tetap kosong, meja makan pemain kosong, dan yang sesofa selalu sesama pria atau sesama wanita.
- **Ringan**: perabot digambar sekaligus per jenis. Isi lobi Madinah hanya digambar bila pemain di dalam atau di depan pintunya. Segitiga terbanyak 298 ribu (Madinah, kualitas tinggi, bersama rombongan) dan 97 ribu pada kualitas rendah; batasnya 300 ribu.
- **Diuji**: semua tes dan build lulus; misi `zamzam`, `medinah`, `hari1`, `madinah`, `belanja`, `miqat`, dan `journey` selesai otomatis.
- **Kekurangan**: orang tanpa nama bisa ditembus pemain, dan antreannya tidak maju. Lampu plafon lobi Madinah hanya tampilan, jadi malam hari lantainya masih agak gelap. Tata letak hotel rekaan. **Belum diuji**: FPS di HP sungguhan.

## Lorong di balik dinding Mataf (2026-12-31)

Cabang `claude/haram-lorong`, dari `main` (`62f52c7`). Tahap kedua Masjidil Haram menurut gambar pemilik (F12): 57 menjadi 65 persen di `docs/KEMIRIPAN-HARAM.md`. Lorong di gambar terletak tepat di balik dinding Mataf, jadi di permainan ia adalah lantai dasar di bawah teras, bukan terasnya.

- **Tata letak** (`config/lorongMataf.ts`): 25 pilar lebar di bawah kaki lengkung lantai atas, 22 pilar dinding, 27 petak langit-langit. 216 tiang kecil di jalur itu dihapus dari lantai dasar (`hallCells`); tiang lantai Mataf di bawahnya tidak berubah (`ringCells`).
- **Bentuk** (`render/haram/lorongMatafGeo.ts`, `LorongMataf.tsx`): langit-langit petak bintang berkubah, pilar berkepala sarang tawon, lantai berbintik bergaris hitam, pagar batu berpanel gelap di lima lubang tangga. Gambarnya dibuat sendiri (`lorongTexture`, `terrazzoTexture`), tanpa tulisan dan tanpa berkas baru untuk diunduh. Tidak digambar bagi pemain di atap.
- **Dinding Mataf** sekarang berkerawang dan berbingkai juga di sisi dalamnya.
- **Jalan otomatis** digeser ke tengah celah antarpilar; dua lengkung gerbang yang jatuh di tepi lorong (Al-Quds dan satu di selatan) dihapus.
- **Segitiga per layar** (9 titik, 8 arah): paling banyak 295.000 di kualitas tinggi (Mataf barat; batasnya 300.000) dan 188.000 di kualitas rendah. Diukur sebelum garis hitam lantai disembunyikan dari lantai Mataf. Satu arah di lorong barat kualitas rendah tidak terbaca.
- **Uji**: 1.189 test, pemeriksaan tipe dan build lulus; 7 uji jalan baru (`rute-lorong-mataf.json`) dan 18 di tepi Mataf lulus di Chrome; misi `umrah` selesai.
- **Ikut hilang dari jalur itu**: 48 kipas (668 menjadi 620) dan 39 rak mushaf yang menempel di tiang kecil (559 menjadi 520).
- **Kekurangan**: kubah kecil di sekeliling kubah utama digambar datar; panel pagar tidak tembus pandang; semua ukuran perkiraan dari gambar.
- **Belum diuji**: HP dan laptop sungguhan, Safari.
- **Tangga teras barat dan ramp ruang salat barat dihapus** atas persetujuan pemilik: keduanya karangan, tidak ada di peta (`docs/PETA-LIFT-TANGGA.md`). Langit-langit lorong dan lantai teras di atasnya sekarang utuh. Naik dan turun lantai atas di gedung lama lewat eskalator Gerbang Raja Fahd; pengguna kursi roda lewat lift. Rute misi jelajah gedung dialihkan ke sana, sekitar 300 m lebih panjang.
- **Langit-langit ringan** (`jauh` di `lorongMatafGeo.ts`) menggantikan kubah kecilnya bagi pemain di lantai Mataf, karena satu arah di Mataf barat laut sempat 306.000 segitiga. Sesudahnya paling banyak 291.000 di titik itu (versi tayang 286.000).
- **Uji sesudah penghapusan**: 1.190 test, pemeriksaan tipe dan build lulus; 9 uji jalan (`rute-lorong-mataf.json`) dan misi `interior` serta `umrah` selesai di Chrome.
- **Masih karangan dan dibiarkan**: lift barat, dan tangga, dua eskalator serta lift di lorong timur.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB.

## Muka luar Masjid Quba menurut gambar pemilik (2026-12-31)

Cabang `claude/quba-luar`, dari `main` (`62f52c7`). Permintaan pemilik proyek: lanjutkan dengan gambar kirimannya (31 gambar model 3D Masjid Quba; dilihat saja, tidak disimpan).

- **Digambar dengan kode** (`config/qubaLuar.ts`, `render/madinah/qubaLuarGeo.ts`, `qubaLuarTex.ts`, `QubaLuar.tsx`): dinding batu kelabu dan putih, mahkota tembok berlubang wajik, dua gerbang lengkung tiga di tiap sisi barat dan timur dengan empat pintu kayu di antaranya, gapura utara, dinding kiblat dengan penopang mihrab, ruang kubah besar yang lebih tinggi, enam kubah besar, 56 kubah kecil (sebelumnya 48), dan empat menara di atas sudut bangunan (sebelumnya di luar sudut). Tidak ada berkas unduhan baru.
- **Ruang dalam tetap** (`quba.glb`). Modul atap dan mahkota lamanya (`qb_atap_*`, `qb_mahkota`) masih ada di berkas itu tetapi tidak dipakai lagi.
- **Tenda halaman** digambar terlipat, karena halaman pada gambar terbuka.
- **Pintu**: bukaan gerbang menyempit dari 4,8 m menjadi 2,8 m. Gerbang barat, timur dan utara di tempat lama tetap terbuka; gerbang lain dan semua pintu kayu tertutup dan tidak bisa dibuka.
- **Tanpa tulisan**: medali pintu dan bidang di bawah lengkung tiga dibiarkan kosong berhias, menunggu berkas kaligrafi yang diperiksa pemilik.
- **Segitiga per layar** (kualitas tinggi, 8 arah): serambi utara 257.000, sebelumnya 417.000; empat titik lain di bawah 200.000. Di bawah atap dipakai bentuk luar yang ringan, dan jarak model rinci lampu dipendekkan.
- **Uji**: test, pemeriksaan tipe dan build lulus; misi `quba` (pria dan wanita), `hari1`, `madinah` dan `tl` selesai di Chrome (sebelum bentuk ringan di bawah atap dipasang, yang hanya mengubah tampilan).
- **Kekurangan**: ukuran diskala dari gambar (PERKIRAAN); pengeras suara di mahkota tembok belum digambar; lengkung halaman masih bentuk lama, sedangkan pada gambar tiangnya lebih ramping dan lengkungnya bulat. **Belum diuji**: HP dan laptop sungguhan, Safari.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB.

## Muka luar Mas'a, ujung Safa dan ujung Marwah (2026-12-31, tayang)

- **Bentuk baru dari kode**: `render/haram/masaaLuarGeo.ts` (bentuk, tiga tingkat rincian), `masaaLuarTex.ts` (satu lembar gambar 2048 × 1024), `MasaaLuar.tsx` (gambar), `fasadMasaa.ts` (penataan). Menggantikan modul `ms_*` di `fasad_haram.glb`, kecuali kubah Marwah. Modul lama masih tersimpan di berkas itu tetapi tidak dipakai; membuangnya perlu Blender.
- **Satu bahan** untuk semua petak: tiga jalur gambar berulang mendatar (marmer biru, ukiran putih, kisi), dan bidangnya dipotong di tiap batas jalur. `InstLod` menerima bentuk dari kode lewat `bentuk`.
- **Tabrakan**: kaki tiang dan alas batunya padat sampai 1,8 m di luar garis dinding (`padatMasaa`), dan ikut diperiksa untuk jalur jamaah (`diMukaMasaa` di `data/haramObstacles.ts`). Pintu, gerbang, tangga Pintu 15 dan kedua bangunan naik tetap terbuka.
- **Ujung Safa** tujuh bidang datar mengikuti busur lama, jadi garis tabrakan dan jarak ke Jembatan Ajyad tidak berubah.
- **Uji jalan** baru: `tools/browser-test/haram/rute-muka-masaa.json`.
- **Belum**: tangga luar kembar seperti di gambar, pintu di lengkung ujung Safa, blok persegi di timurnya. Belum diuji di HP sungguhan.
- **Beban gambar** (Chrome tanpa kartu grafis, 1280 × 720): sudut utara 223 ribu segitiga, Pintu 15 257 ribu, ujung Safa 308 ribu; versi lama di sudut yang sama 268, 300 dan 315 ribu. Kualitas otomatisnya tidak selalu sama saat diukur, jadi selisihnya hanya kira-kira.

## Sisi melengkung luar Masjidil Haram (2026-12-31)

Cabang `claude/haram-sisi-lengkung`, dari `main` (`25a7758`). Permintaan pemilik proyek: lanjut ke sisi melengkung.

- **Bentuk baru dari kode**: `render/haram/sisiLengkungGeo.ts` (tiga tingkat rincian), `sisiLengkungTex.ts` (satu lembar gambar 2048 × 1024, tanpa tulisan), `SisiLengkung.tsx`. Alat gambar bersama dengan muka Mas'a dipindah ke `kumpul.ts`; keluaran muka Mas'a tidak berubah.
- **Gerbang batu** (`BATU`, `petakBatu`, `padatBatu`, `pintuSamping` di `config/haramGates.ts`): Al-Quds, Al-Hudaybiyah dan Ajyad. Pintu lama di dalam portal diganti satu pintu tengah selebar 9 m dan pintu di balik tiap lengkung samping. Ajyad hanya dua lengkung, supaya jembatan pendek ke lantai atas tidak tertutup.
- **Dinding bangunan** dipotong menurut `dindingLuar()`, dan batas tabrakan mengikuti potongan yang sama (`GROUND_WALLS`).
- **Batu kelabu muda** dipakai di semua ruas luar kecuali sayap Raja Fahd (ruas 9 sampai 18) dan sisi Mas'a.
- **Di balik tangga kiri Gerbang 1** dindingnya polos, karena bukaan petak jendela menumpuk dengan pintu tangganya.
- **Beban gambar** (Chrome tanpa kartu grafis, 1280 × 720, angka tertinggi di kualitas tinggi): dekat Al-Quds 189 dan 220 ribu segitiga, dekat Al-Hudaybiyah 195 ribu, dari bawah jembatan 332 ribu; versi lama di titik yang sama 205, 223, 214 dan 340 ribu. Titik terakhir melewati batas 300 ribu sejak sebelum tahap ini.
- **Uji jalan**: `rute-gerbang.json` diperbarui; pintu tengah dan samping bisa dilewati, pilar dan dinding di antaranya menahan. 74 rute lama di sekitarnya dan misi `1`, `sai`, `interior`, `hari1` selesai.
- **Belum**: gerbang Umrah, Al-Fath dan Raja Abdulaziz masih bentuk lama. Belum diuji di HP sungguhan dan Safari.
- **Status**: disetujui pemilik dan ditayangkan 2026-12-31 WIB.

## Ruang dalam Masjid Quba menurut gambar pemilik (2026-12-31)

Cabang `claude/quba-dalam`, disetujui pemilik dan ditayangkan 2026-12-31. Acuannya 17 gambar model 3D dari pemilik ([Q10] di `docs/UKURAN.md`), dilihat saja dan tidak disimpan di repo.

- **Bentuk dari kode**: `render/madinah/qubaDalamGeo.ts` (bentuk), `qubaDalamTex.ts` (satu lembar gambar, karpet, lantai halaman), `QubaDalam.tsx`; letaknya di `qubaModules.ts`, ukurannya di `config/quba.ts`. Isinya dinding kiblat, mimbar, lampu dua lingkaran berkipas, 20 lemari tinggi, balkon, langit-langit kubah, karpet merah, lantai halaman hitam putih, dan satu lengkung besar di tepi selatan halaman.
- **Ukiran NURBS dan SubD** (permintaan pemilik): `tools/rhino/ukiran_quba.py` membuat muqarnas relung mihrab (empat tingkat, tujuh sel, tangkai gantung), muqarnas kepala tiang (tiga tingkat, lima sel tiap muka), kepala tiang kecil mihrab, serta tritisan dan mahkota daun mimbar. Semuanya permukaan NURBS yang ditulis ke `tools/rhino/out/ukir_*.3dm`. Daun mahkotanya jaring kendali yang dihaluskan Catmull-Clark (SubD) di Blender. Rhino sendiri tidak dijalankan (hanya ada di Windows); berkasnya dibuat dengan `rhino3dm` dan belum dibuka di Rhino.
- **Blender**: `build_quba.py` merakitnya ke `quba.glb` bersama hitungan cahaya, dan cahaya seluruh modul Quba dihitung ulang dengan susunan yang baru. Muka kepala tiang yang halus difoto lalu dipasang sebagai gambar untuk jarak jauh. Modul lama yang sudah diganti (mihrab, mimbar, lampu, tenda, papan, medali) dikeluarkan; berkasnya 1.226 KB (sebelumnya 1.234 KB).
- **Film**: `tools/blender/film_ukiran_quba.py` lalu `video/src/Ukiran.tsx` (komposisi `UkiranQuba`). Tidak dipasang di situs.
- **Beban** (kualitas tinggi, 1280 × 720): paling berat 254 ribu segitiga (pandangan ke halaman); mihrab 102 ribu, dari dekat 108 ribu. Batasnya 300 ribu.
- **Kekurangan**: ukuran perkiraan; bidang kaligrafi kosong menunggu berkas yang diperiksa pemilik; balkon hanya dilihat; papan "Area Shalat Pria" pindah ke lengkung samping supaya mihrab terlihat; belum diuji di HP sungguhan dan Safari. Foto [Q8] memperlihatkan karpet krem, lampu tiga cincin, marmer merah dan tenda; di sini mengikuti gambar pemilik.

**Belum dikerjakan dari 17 gambar itu**: pintu merah-emas di dalam ceruk stalaktit dan tugu marmer bergulung di dinding samping; pagar, tangga dan pohon kurma di luar; lingkungan sekitarnya menurut denah dari atas.

## Muqarnas lain: gerbang, menara dan kubah (2026-12-31)

Cabang `claude/muqarnas`, dari `main` (`89b1617`), disetujui pemilik dan ditayangkan. Permintaan pemilik: lanjut ke muqarnas yang lain. Semuanya permukaan NURBS dari `tools/rhino/ukiran_lain.py`, dirakit di Blender.

- **Enam gerbang lengkung tiga Masjid Quba**: papan bercorak bintang di atas pintu diganti relung empat tingkat dengan tudung beralur (`qb_gerbang`). Bingkainya maju dari dinding di atas pilaster batu, dan daun pintunya merah-emas tanpa tulisan.
- **Balkon empat menara Masjid Quba**: konsol tiga tingkat yang sungguh berbentuk (`qb_balkon`), sebelumnya gambar datar.
- **Kubah sayap Raja Fahd**: peralihan persegi ke lingkaran kini pendentif delapan tingkat, dengan dinding bata merah muda di antaranya (`ih_kubah`). Supaya muat, tambur dan cangkang dalamnya naik 1,9 m; puncak dalam menjadi 11,9 m di atas plafon.
- **Balkon menara Masjidil Haram**: konsol yang sama, satu modul dipakai bersama (`menara_konsol`), berbentuk penuh sampai 65 m.
- **Diperbaiki sekalian**: kepala tiang dalam Quba di samping gerbang menembus relung pintu, jadi dirampingkan.
- **Berkas**: `fasad_haram.glb` 3,02 MiB, sehingga batas ujinya naik dari 3 menjadi 3,1 MiB; `interior_haram.glb` 1.016 KB (sebelumnya 870 KB); `quba.glb` 1.256 KB. Ketiganya dimuat per kawasan, bukan di awal.
- **Beban** (kualitas tinggi, 960 × 600): gerbang Quba 201 ribu segitiga, kubah 197 ribu, menara Masjidil Haram 66 ribu. Angkanya berubah menurut jumlah jamaah yang sedang tampak. Batasnya 300 ribu.
- **Uji**: seluruh test, pemeriksaan tipe dan build lulus; misi `quba`, `interior` (pria) dan `hari1` (pria dan wanita) selesai di Chrome.
- **Kekurangan**: ukuran dan jumlah sel perkiraan; warna bata dari satu foto. Muqarnas kepala tiang, pita gerbang dan ceruk dinding di Masjidil Haram, serta pelipit dinding Masjid Nabawi, masih gambar datar. Belum diuji di HP sungguhan dan Safari.

## Muqarnas kepala tiang Masjidil Haram (2026-12-31)

Cabang `claude/muqarnas-tiang`, dari `main` (`9b84e69`), disetujui pemilik dan ditayangkan. Permintaan pemilik: muqarnas kepala tiang. Permukaan NURBS dari `tools/rhino/ukiran_tiang.py`, dirakit di Blender.

- **Tiga jenis kepala tiang**: perluasan Saudi pertama (`ih_kepala`, 1.443 buah), lantai dasar sayap Raja Fahd (`ih_kepala5`, 697) dan lantai atasnya (`ih_kapital`, 689). Gambar datarnya diganti ukiran: dua tingkat muqarnas dari batang bulat ke bujur sangkar, pita zigzag, lima lengkung kecil tiap muka, dan ceruk tiga tingkat yang diapit gerigi.
- **Dekat dan jauh**: ukiran penuh (sekitar 5 ribu segitiga) hanya sampai 5 m dari pemain, 7 m di kualitas tinggi. Lebih jauh dari itu dipakai bidang sederhana (144 sampai 160 segitiga) bergambar foto ukiran halusnya, yang dibuat Blender dari permukaan yang sama.
- **Badan pengganti di `masjid.glb`** (dipakai sebelum interior terunduh) menembus ceruk baru, jadi dirampingkan di tingkat terdekat. `masjid.glb` dibangun ulang dengan `build_tahap2.py`; gambar dan ukuran modul lainnya dicocokkan dan sama.
- **Berkas**: `interior_haram.glb` 1.227 KB (sebelumnya 1.016 KB), batas ujinya naik dari 1 menjadi 1,25 MiB, dan batas segitiga ketiga kepala tiang dari 3.000 menjadi 5.200. `masjid.glb` 707 KB (sebelumnya 748 KB).
- **Beban**: dihitung dari letak semua tiang, tambahannya di kualitas tinggi rata-rata 5 sampai 9 ribu segitiga per layar, paling banyak 21 ribu. Diukur di Chrome (kualitas tinggi, 960 × 600), puncaknya di sayap 146 ribu (sebelumnya 132 ribu) dan di cincin 197 ribu (192 ribu). Sesekali tercatat 317 sampai 328 ribu, juga di versi lama, di atas batas 300 ribu; penyebabnya belum dicari.
- **Uji**: seluruh test, pemeriksaan tipe dan build lulus; misi `interior` (pria) dan `hari1` (wanita) selesai di Chrome.
- **Kekurangan**: jumlah sel dan ukuran perkiraan dari foto. Di foto asli, lengkung kecil sayap berbingkai ganda dan ceruknya berpanel sulur di atasnya; di sini polos. Pergantian bentuk penuh ke gambar bisa terlihat saat berjalan mendekat. Kepala pilar persegi di tepi susunan, pita gerbang dan ceruk dinding masih seperti semula. Belum diuji di HP sungguhan dan Safari.

## Jamaah: kerudung organik dan kerumunan lebih ramai (2027-01-01)

Cabang `claude/jamaah-organik`, disetujui pemilik dan ditayangkan. Permintaan pemilik: kerjakan manusia atau populasinya, dengan SubD dan NURBS Rhino untuk bentuk yang organik.

- **Enam model kerudung** dibentuk ulang dari `tools/rhino/jamaah.py`: tiap model satu lembar kain SubD, disertai permukaan NURBS yang sama (`out/kerudung.3dm`). Blender menjauhkan kain dari bahu, lalu lipatan halusnya dipanggang ke gambar (`lipatan_hijab*.webp`, 512 piksel, hanya gambar model yang dipakai tokohnya yang diunduh). Sebelumnya bentuknya dari rumus dan terlihat seperti cangkang.
- **Tingkat "sangat jauh"** (sekitar 130 segitiga per orang, tanpa bayangan) ditambahkan di bawah tiga tingkat lama, dan jarak pergantiannya diperpendek, supaya orangnya bisa jauh lebih banyak.
- **Masjidil Haram**: jumlah dasar jamaah 110 / 150 / 420 / 520 menurut kualitas (sebelumnya 60 / 60 / 140 / 260), dikalikan waktu seperti semula. Kawasan lain memakai angka lama.
- **Lajur tawaf**: orang tawaf berjalan di lingkaran-lingkaran sepusat, selajur sekecepatan, jadi tidak saling menembus (diuji di semua jumlah). Lebih rapat di dekat Ka'bah, makin longgar ke luar. Jamaah lanjut usia punya lajur pelan di lingkar luar; rombongan paling banyak empat.
- **Ruang salat Masjid Nabawi**: 40 / 70 / 220 / 360 orang (sebelumnya 14 / 24 / 70 / 70), saf depan lebih penuh, dan satu dari tiga memperagakan salat; sebelumnya semuanya duduk diam.
- **Diperbaiki sekalian**: bercak warna kulit di pinggul pada tingkat jauh.
- **Berkas**: `minifig_crowd.glb` 410 KB (batas ujinya naik dari 400 menjadi 440 KB); gambar lipatan semuanya di bawah 500 KB (sebelumnya 400 KB).
- **Beban** (kualitas tinggi, 8 arah per titik, sesudah digabung dengan lantai Mataf): Mataf siang dari 8 titik paling banyak 284 ribu segitiga (diukur saat jumlah dasarnya 560), magrib dari 2 titik terberat 284 ribu; ruang salat Nabawi dari 3 titik 288 ribu. Batasnya 300 ribu. Dengan 700 orang puncaknya 339 ribu, karena itu jumlahnya diturunkan. Kualitas rendah dan sedang di Mataf 156 sampai 177 ribu. Barisan uji `?barisan=1` memang di atas batas (282 sampai 332 ribu); sekali tercatat 643 ribu di sana, tidak terulang, penyebabnya belum dicari.
- **Uji**: seluruh test (1.272), pemeriksaan tipe dan build lulus; misi `umrah` (wanita) dan `interior` (pria) selesai di Chrome pada build terakhir, `umrah` (pria), `interior` (wanita) dan `hari1` (pria dan wanita) pada build sebelumnya.
- **Kekurangan**: jumlah dan kerapatan perkiraan, masih jauh di bawah keadaan ramai yang sebenarnya. Kain ihram pria di kerumunan dan ujung kain saat sujud masih kaku. Tokoh tetap tanpa wajah. Belum diuji di HP sungguhan dan Safari.

## Raudhah putaran keempat (2027-01-01)

Cabang `claude/raudhah-4` (PR 49), disetujui pemilik dan ditayangkan. Permintaan pemilik: "Lanjutkan Raudhah".

- **Cara menilai diperketat**: delapan gambar pemilik (nomor 8 sampai 15) dipotret ulang dari sudut yang sama di permainan, lalu dijajarkan. Dengan cara itu versi yang sudah tayang hanya bernilai sekitar 69 persen, bukan 91 persen seperti yang ditulis sebelumnya. Sesudah putaran ini 90 persen, sementara (`docs/KEMIRIPAN-RAUDHAH.md`).
- **Mihrab Sulaimani**: sekarang beratap limas, bermahkota emas, berpita kuning, berceruk marmer putih, diapit dua gapura. Sebelumnya hanya kotak bertatah.
- **Mihrab Utsmani**: tebakan lama (bingkai emas dan papan merah panjang) diganti susunan dari gambar 11.
- **Lampu** gantung dan lampu balok, **pagar Dakka**, **pintu dan jam di dinding barat**, **panel tiang Raudhah**, **ubin dan papan merah dinding**, **sisi mimbar**, dan **kotak pendingin jendela** dibentuk atau digambar ulang dari gambar.
- **Rak mushaf** di sisi utara kamar makam menahan pemain; uji memastikan rute misi tidak terpotong.
- **Papan nama Mihrab Sulaimani** pindah ke tiang sebelahnya, supaya atapnya tidak tertutup.
- **Berkas**: `nabawi_dalam.glb` 1,97 MB (sebelumnya 1,78 MB; batas uji 2 MB, tidak dinaikkan).
- **Beban** (kualitas tinggi, 8 arah per titik, 11 titik di bagian Utsmani): paling banyak 295 ribu segitiga (batas 300 ribu), di utara Mihrab Utsmani menghadap ke utara. Supaya muat, bentuk penuh beberapa benda dipakai dari jarak yang lebih dekat.
- **Kekurangan**: semua bidang kaligrafi masih kosong. Lukisan kubah, jalinan di muka mihrab, lebar Mihrab Sulaimani, dan motif karpet masih lebih sederhana dari gambar. Di gambar ada dua macam panel tiang Raudhah; di sini satu. Belum diuji di HP sungguhan dan Safari.

## Kain ihram organik (2027-01-01)

Cabang `claude/kain-ihram`, disetujui pemilik dan ditayangkan. Permintaan pemilik: "Kain ihram".

- **Tiga kain** (izar, rida, rida saat idtiba') dibentuk ulang dari `tools/rhino/ihram.py`. Tiap kain satu lembar terbuka yang benar-benar dililitkan, bukan bentuk padat: `out/ihram.3dm` memuat SubD setebal 4 mm dan permukaan NURBS-nya. Grasshopper tidak dipakai.
- **Izar** melilit satu putaran lebih, ujungnya menumpuk di depan, tepi atasnya digulung. **Rida** menutup kedua bahu dan ujungnya disampirkan ke bahu kiri. **Idtiba'** lewat bawah ketiak kanan, jadi hanya bahu kanan yang terbuka.
- **Builder**: kelas `LembarBuka` menjaga jarak kain dari badan dan dari lilitan di bawahnya, menambah kerut halus dan keliman, dan membuat rumbai di ujung kain. Baris jaringnya dirapatkan di lutut.
- **Gerak**: ujung kain di punggung ikut badan, bukan lengan, jadi tidak melar saat sujud dan duduk; izar lebih tegas ikut kaki di sisinya (jenis bobot `sarung`). Ujung kain yang runcing saat sujud hilang.
- **Anyaman handuk** di shader ditipiskan (relief 2,1 mm menjadi 0,7 mm), supaya lipatannya yang terlihat. Tengkuk sekarang sewarna kulit.
- **Alat uji** `?barisan=1` ditambah tiga contoh idtiba'.
- **Berkas**: `minifig.glb` 646 KB (sebelumnya 675 KB), `minifig_crowd.glb` 412 KB.
- **Beban** (kualitas tinggi, 8 arah per titik): Mataf siang dari 4 titik paling banyak 277 ribu segitiga, magrib dari 2 titik 277 ribu (batas 300 ribu). Ruang salat Nabawi tidak diukur ulang, karena jamaahnya tidak berihram.
- **Uji**: seluruh test (1.288), pemeriksaan tipe dan build lulus; misi `umrah` (pria, tujuh putaran tawaf dan tujuh sa'i) dan `interior` (pria) selesai di Chrome.
- **Kekurangan**: saat lari kencang masih bisa terlihat celah kecil di tepi izar dan di siku kiri. Kain bergerak mengikuti tulang, bukan simulasi kain. Cara melilit, ukuran dan lipatannya PERKIRAAN. Belum diuji di HP sungguhan dan Safari.

## Tangan jamaah (2027-01-01)

Cabang `claude/tangan-jamaah`, disetujui pemilik dan ditayangkan. Permintaan pemilik: "Tayangkan lalu lanjut" (lanjutan kain ihram).

- **Sebabnya jari dulu menyatu**: jarak antarjari hampir nol, lalu dilebur 6 mm dan disederhanakan otomatis menjadi 246 segitiga, sehingga ujungnya meruncing.
- **Jari baru** dari `tools/rhino/jari.py`: lima tabung SubD/NURBS dengan buku jari, bantalan ujung, lengkung dan renggang yang berbeda tiap jari (`out/jari.3dm`). Grasshopper tidak dipakai.
- **Jaring** (`jala_tangan` di `build_human.py`) disusun per ruas: telapak dan empat jari satu jaring yang berbagi titik di sela jari; jempol tabung sendiri. Pemain 315 segitiga per tangan, kerumunan dekat 146 (sebelumnya 100). Badan atas di balik kain dikurangi 130 segitiga (kerumunan dekat 20) supaya satu orang tetap di bawah batas 5.000. Kerumunan sedang dan jauh tidak berubah.
- **Sedekap kerumunan dibetulkan** (`FOLD_ARM` di `data/haramPrayer.ts`): dulu kedua tangan muncul terpisah di sisi luar dada; sekarang telapak kanan di atas, tangan kiri di baliknya.
- **Alat uji** `?barisan=1` ditambah sedekap kerumunan berabaya dan bergamis.
- **Berkas**: `minifig.glb` 646 KB, `minifig_crowd.glb` 413 KB (praktis tetap).
- **Beban** (kualitas tinggi, 8 arah per titik): Mataf siang dari 4 titik paling banyak 268 ribu segitiga, magrib dari 2 titik 276 ribu (batas 300 ribu). Di `?barisan=1` satu foto lagi-lagi membaca angka yang janggal (678 ribu, foto lain di titik sejenis sekitar 330 ribu); sebabnya belum diketahui.
- **Uji**: seluruh test (1.289), pemeriksaan tipe dan build lulus; misi `umrah` wanita (tujuh putaran tawaf dan tujuh sa'i) selesai di Chrome.
- **Kekurangan**: empat jari masih bergerak bersama (satu tulang), jadi tangan belum benar-benar menggenggam tongkat atau gagang kursi roda. Kuku tidak dibuat. Ukuran jari PERKIRAAN. Belum diuji di HP sungguhan dan Safari.

## Tangan menggenggam (2027-01-02)

Cabang `claude/genggaman`, disetujui pemilik dan tayang 2027-01-02. Putaran kedua: kekurangannya diperbaiki dulu. Putaran ketiga: pemilik menyebut bentuk jari, cara memegang, dan gerak berjalan masih kurang; lihat juga bagian "Gerak berjalan" di bawah.

- **Sebelumnya** tangan yang memegang tongkat, gagang kursi roda, bendera, tas dan gelas tetap terbuka: bendanya hanya menempel di telapak. Gagang koper malah 17 cm lebih rendah daripada tangannya.
- **Tulang baru** (`TULANG_TANGAN` di `build_human.py`): buku tengah tiap jari sendiri-sendiri (`telunjuk_`, `tengah_`, `manis_`, `kecil_`) buku ujungnya (`<jari>_ujung_`, hanya tokoh), dan dua ruas jempol (`jempol_`, `ibu_`). Bobotnya dibagi `bobot_jari`. Jari tokoh kini bersisi 8 (446 segitiga satu tangan, sebelumnya 315); gantinya rambut, ransel, tas, ikat pinggang dan tali kartu dikurangi, jadi satu tokoh tetap paling banyak 5.000. Kuku dan garis buku jari dilukis di shader kulit (`NAILS` di `fabric.ts`), tanpa segitiga.
- **Kepalan** (`KEPAL`): sudut tiap jari dihitung dari sendi jari Rhino (`tools/rhino/jari.py`), supaya sumbu tiap ruas berjarak tebal jari ditambah jari-jari batang dari poros batangnya; jempol menyilang di atas batang lalu menutup telunjuk. `pegang` mencari sudut bahu, siku, putaran lengan bawah dan tekuk pergelangan supaya kepalannya tepat di gagang dan searah dengannya.
- **Klip yang menggenggam** ada di `GENGGAM`; hanya klip itu yang membawa jalur gerak jari. Tas tangan dijinjing pada klip mana pun: jari kirinya ditutup di `Character.tsx`. Lansia tanpa tongkat memakai klip lansia yang sama dengan tangan kanan terbuka.
- **Ujung tongkat menapak** (`tancap`, di kerumunan `caneArm` di `render/people/grasp.ts`): ujungnya diam di lantai sekitar setengah langkah selama kaki kiri menapak, lalu diangkat sampai 4,5 cm dan dipindah ke depan bersama ayunan kaki itu. Siku dan pergelangan dicari dengan Newton; gagangnya dinaikkan supaya siku tidak pernah tertekuk ke arah yang salah.
- **Kerumunan**: lansia bertongkat menggenggam lewat shader, di dua tingkat detail terdekat (sampai sekitar 14 m). Di tingkat kedua keempat jari menutup bersama. Selama shalat tongkatnya diletakkan (sebelumnya tetap menempel saat berdiri dan rukuk).
- **Kursi roda**: gagang lebih ramping dan menurun ke arah pendorong; pendorong setinggi 1,68 m dan berdiri 0,72 m di belakang pusat kursi (`CHAIR_GRIP`); penumpang maju 5 cm supaya kainnya tidak menembus sandaran. **Koper**: gagang tarik lebih panjang dan sampai ke tangan (`LUGGAGE`).
- **Diuji** (`grasp.test.ts`) dari berkas yang dikirim ke pemain: sepanjang langkah kepalan paling jauh 1,2 cm dari gagang kursi roda dan 2,5 cm dari gagang koper; ujung tongkat paling dalam 0,8 cm di bawah lantai dan paling tinggi 1,2 cm selama menapak. Contohnya ada di `?barisan=1`.
- **Kekurangan**: bentuk genggaman PERKIRAAN, tanpa foto acuan. Pangkal keempat jari masih satu sendi. Lebih jauh dari sekitar 14 m tangan tetap terbuka. Belum diuji di HP sungguhan dan Safari.

## Gerak berjalan (2027-01-03)

Cabang `claude/genggaman`, disetujui pemilik dan tayang 2027-01-02 bersama tangan menggenggam.

- **Sebelumnya** kaki berayun sebagai sinus: telapak tergelincir, tidak menapak dari tumit, dan irama kerumunan dihitung dari waktu, bukan dari jarak. Selain itu Blender menulis bingkai pertama klip pada detik 1/30, jadi setiap klip berulang berhenti satu bingkai tiap putaran.
- **Rumusnya** di `tools/blender/langkah.py`: letak telapak ditentukan dulu (tumit mendarat, rata, tumit terangkat dengan jari kaki menekuk, diayun), baru sudut pinggul dan lutut dihitung. Dipakai klip `Walk`, `WalkR`, `WalkL`, `Push`, `PushR`, `CarryBag`, `CarryBagR`, `PullSuitcase`, `PullSuitcaseR` (`jalan` di `build_human.py`).
- **Kerumunan** memakai rumus yang sama sebagai deret Fourier (`src/game/data/langkah.json`, ditulis `langkah.py`; `render/people/gait.ts`). Fase dan besar langkah dihitung dari perpindahan orangnya di `Figures.set`; argumen `phase` tinggal berarti berjalan (bukan 0) atau berdiri. Naik-turun badan dihitung di sana juga, jadi pemanggil mengirim tinggi lantai saja.
- **Diuji** (`gait.test.ts`): pangkal jari kaki tokoh yang menapak bergeser kurang dari 2 cm pada kesembilan klip, kerumunan kurang dari 5 cm.
- **Kekurangan**: sudut sendinya mendekati orang berjalan biasa tetapi PERKIRAAN, bukan rekaman gerak. Kaki pemain yang tergelincir dan klip lari sudah dikerjakan di bagian "Badan, lari dan kain yang mengayun".

## Badan, lari dan kain yang mengayun (2027-01-03)

Cabang `claude/genggaman`, putaran keempat, disetujui pemilik dan tayang 2027-01-02. Pemilik memilih empat hal: kaki pemain dan berlari, tangan dan lengan, badan dan kepala, pakaian saat bergerak.

- **Laju pemain**: klip baru `WalkF`, `CarryBagF`, `PullSuitcaseF` (jalan cepat, 3,1 m/dtk) dan `Jog` berumus (4,7 m/dtk, ada saat kedua kaki melayang), masing-masing dengan pasangan `R` untuk kain panjang. `CLIP_PACE`, `clipRate` dan `paceOf` (`render/people/gait.ts`) memilih klip dan kecepatan putarnya dari laju sebenarnya; pergantian irama melanjutkan fase yang sama. Laju pemain sendiri tidak diubah. Jamaah kerumunan yang mengejar pemain melangkah sampai sepertiga lebih panjang.
- **Kepala dan lengan** dari `tools/rhino/tubuh.py` (NURBS): dahi, pelipis, rahang, dagu dan belakang kepala; otot bahu, siku dan lengan bawah. Kepala tetap TANPA wajah. `kecil()` mengecilkan kepala beserta rambut, kerudung dan kopiah menjadi sekitar 7,4 kali tinggi badan, sehingga lehernya lebih jenjang. Badan mendapat otot leher, selangka, dada, belikat dan alur punggung.
- **Simpul `lengan`** (dada, bahu, lengan; 549 segitiga) hanya tampil pada pria berihram. Busana lain menutup semuanya, jadi jatahnya dipakai untuk sepatu (120 segitiga per sisi, bersol) dan kepala. Celana tidak lagi menggelembung di lutut.
- **Ayunan kain** (`render/people/sway.ts`): digeser di shader dari fase langkah, dipakai tokoh dan kerumunan; kain bawah tertinggal di belakang kaki, kain atas dan kerudung berkibar tipis di tepinya. Pada tokoh ayunannya mereda seperti pegas sesudah berhenti dan tepinya tertinggal saat berbelok. Di lutut, tulang `lipat_` menekuk setengah tekukan kaki supaya kainnya melengkung.
- **Galat lama diperbaiki**: saat `bake_folds` membuat gambar lipatan, segitiga rumbai ikut digambar memakai koordinat dalam meter dan menimpa 77% gambar kain bawah ihram, jadi lipatannya tidak pernah tampil. Sekarang rumbai dilewati.
- **Diuji**: kaki tokoh yang menapak tidak tergelincir di semua klip `CLIP_PACE`, termasuk jalan cepat dan lari (`gait.test.ts`). Beban puncak 282 ribu segitiga (bersama atap yang baru). `minifig.glb` naik dari 706 ke 747 KB, batas ujinya dinaikkan dari 720 ke 780 KB.
- **Kekurangan**: bentuk badan, kepala dan ayunan kain PERKIRAAN, bukan hasil ukur, rekaman atau simulasi kain. Di belakang lutut kain masih berlipat agak tajam saat langkah terpanjang. Dorong kursi roda pada laju pemain masih tergelincir, karena klip `Push` hanya punya langkah biasa. Saat tertahan dinding kaki tetap melangkah. Belum diuji di HP sungguhan dan Safari.

## Jamaah di pelataran Masjid Nabawi (2027-01-02)

Cabang `claude/nabawi-jamaah` (PR 53), disetujui pemilik dan ditayangkan. Permintaan pemilik: "Lanjut ramaikan pelataran Masjid Nabawi", lalu "Posisi jamaah harus berada dibelakang posisi imam".

- **Penghuni** (`data/pelataranNabawi.ts`): sekitar 5.900 orang tanpa nama di seluruh pelataran. Ada yang bersandar di umpak payung, duduk melingkar, bersaf di atas sajadah, berdiri bercakap-cakap, dan berjalan berdua atau sendiri dari gerbang pagar ke gerbang masjid (naik tangganya), ke toilet, atau menyeberang. Petugas berjaga di gerbang besar dan petugas kebersihan berkeliling.
- **Di belakang imam**: imam berdiri di Mihrab Utsmani di dinding kiblat, jadi saf, sajadah dan yang salat hanya ada di utaranya (`IMAM_Z`). Di pelataran selatan orang hanya duduk bercakap-cakap, berdiri, atau lewat. Dijaga uji, termasuk untuk jamaah di ruang salat.
- **Ringan**: yang digambar hanya yang dekat pemain, paling banyak 120 / 200 / 380 / 560 orang menurut kualitas; makin jauh makin jarang, dan jumlahnya mengikuti waktu dan pilihan "Sepi". Susunannya dihitung sekali, sekitar 0,15 detik di mesin kerja.
- **Jalur** dihitung dari halangan (umpak payung, pagar, bangunan layanan, tangga, orang yang duduk), jadi tidak ada yang menembus. Jalur misi dibiarkan kosong. Pemain didorong pelan memutari orang yang duduk.
- **Pintu**: yang menuju pintu wanita semuanya wanita, yang menuju pintu lain semuanya pria; tiap kelompok duduk sejenis.
- **Pejalan kaki lama** di halaman (jalur lurus yang menembus tiang payung) dihapus; yang di trotoar tetap.
- **Beban** (kualitas tinggi, 8 arah per titik, 10 titik): paling banyak 282 ribu segitiga (batas 300 ribu).
- **Uji**: seluruh test (1.329), pemeriksaan tipe dan build lulus; misi `nabawi`, `hari1` dan `ziarahMd` selesai di Chrome.
- **Kekurangan**: jumlah, letak dan jalurnya perkiraan, jauh di bawah keadaan ramai. Tidak ada salat berjamaah dan tokoh imam; yang diperagakan salat sunnah sendiri-sendiri. Orang muncul dan hilang bertahap di kejauhan (sekitar 20 sampai 40 m di HP menengah). Belum ada anak-anak dan kursi roda. Belum diuji di HP sungguhan dan Safari.

## Informasi tempat (2027-01-02)

Cabang `claude/info-tempat` (PR 54), disetujui pemilik dan ditayangkan. Permintaan pemilik: "Saya ingin di game ini diberikan informasi yang bermanfaat, seperti toilet, gerbang, perpustakaan, raudhah, hotel dll".

- **Baris "Di dekat Anda"** (`ui/InfoChip.tsx`) di Masjid Nabawi dan Masjidil Haram: menyebut tempat terdekat; ditekan, keluar keterangannya. Bila tidak ada tempat di dekatnya, baris itu menjadi ajakan membuka peta. Disembunyikan saat tawaf, sa'i, dan di Mode Latihan.
- **Peta sekitar Masjid Nabawi** (`ui/PetaMadinah.tsx`, data `data/infoTempat.ts`): 36 toilet bernomor, 21 gerbang masjid, semua gerbang halaman, Raudhah, Muwajahah, perpustakaan, area salat, Zamzam, 27 hotel, toko, halte, Baqi' dan tiga masjid bersejarah. Bisa dicari dan dipilih per jenis, yang terdekat di atas, dengan keterangan, asal datanya, dan tombol "Tunjukkan arah". Peta seluruh kota tetap ada di sebelahnya.
- **Tunjukkan arah** sekarang juga bekerja di tengah misi: tujuan yang dipilih didahulukan sampai tiba atau dibatalkan, lalu kembali ke misi.
- **Peta Masjidil Haram** mendapat pilihan jenis (toilet, Zamzam, gerbang, lift, tempat duduk, ibadah) dengan yang terdekat di atas.
- **Papan perpustakaan** di dinding barat dekat Gerbang 10–11.
- **Sumber**: nomor dan letak dari OpenStreetMap seperti semula. Perpustakaan: Saudipedia (https://saudipedia.com/مكتبة-المسجد-النبوي) menyebut atap barat; Wikipedia Arab menyebut eskalator nomor 10. Jam buka tidak ditulis karena sumbernya berbeda-beda. Keterangan Raudhah memakai teks misi yang sudah ada, tetap "belum ditinjau pembimbing".
- **Uji**: seluruh test (1.335), pemeriksaan tipe dan build lulus; misi `nabawi` dan `interior` selesai di Chrome; tampilan dicek di lebar 360 px dan 1.280 px.
- **Kekurangan**: penunjuk arah di Madinah berupa panah lurus, bukan rute jalan. Museum, klinik, kursi roda, dan pos barang hilang belum dimuat karena letaknya belum punya sumber yang bisa dibuka. Bagian dalam toilet dan perpustakaan belum dibuat. Belum diuji di HP sungguhan dan Safari.

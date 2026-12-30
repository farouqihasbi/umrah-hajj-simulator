# Pembuat karakter (Blender)

## Karakter yang dipakai game: `build_human.py`

`python build_human.py <OUT> [kerumunan | nama_simpul,...]` (butuh bpy, numpy, scipy, scikit-image; sekitar 2 menit) menulis `minifig.glb`, `minifig_crowd.glb` dan `manusia.blend`. Argumen `kerumunan` hanya membuat model kerumunan. Badan dan busana dibentuk dari medan jarak (SDF), dijadikan mesh, disederhanakan, lalu diberi bayangan celah (AO) sebagai warna titik.

Lengan, tangan dan telapak kaki dibaca dari permukaan NURBS Rhino, `tools/rhino/out/tangan_kaki.json` (`NURBS`, `nurbs()`); cara mengubahnya di `tools/rhino/README.md`. Klip `Salat` dibaca dari `gerak_salat.json`, yang dibuat dari berkas rujukan dengan `blender --background --factory-startup --python tools/blender/ambil_gerak_salat.py -- <berkas.glb>` (kredit dan lisensi: `docs/LISENSI-ASET.md`). Kedua JSON itu tersimpan di repo, jadi Rhino dan berkas rujukan tidak diperlukan untuk membuat ulang tokohnya.

Skrip ini juga memanggang lipatan kain ke `lipatan_<simpul>.webp` (`FOLDS`, `bake_folds`). Sesudahnya salin kedua GLB dan semua gambar itu ke `public/assets/characters/`, jalankan `bun tools/assets/compress_minifig.mjs` dan `bun tools/assets/compress_minifig.mjs characters/minifig_crowd.glb`, lalu `bun test src/game/render/people`.

- Anggaran segitiga: tabel `TRIS`, per potongan, untuk empat tingkat (pemain, kerumunan dekat, sedang, jauh). Satu orang lengkap paling banyak 5.000 (pemain), lalu 3.300 / 1.800 / 450.
- Badan pemain dibuat dari dua potong yang disambung di pinggang (`body_up`, `body_low`); kerumunan tetap satu potong (`body_fn`). Pinggang selalu tertutup kain di setiap busana.
- Hijab memakai bobot `over`: mengikuti kain abaya di bawahnya. Bila bentuk abaya atau lengannya diubah, hijab ikut menyesuaikan sendiri.
- `minifig_crowd.glb`: nama simpul berakhiran `_lod0..2`. Jarak pergantiannya di `src/game/render/people/crowdLod.ts`.
- 30 tulang: hips, torso, head, skirt, dan kiri-kanan arm, siku, fore, palm, jari, leg, paha, lipat, shin, foot, toe, kain, ujung. `ujung` hanya berbobot di gamis wanita: saat sujud ia memipihkan ujung gamis yang lebar supaya jatuh di atas tumit. `palm` (pergelangan) dan `jari` hanya digerakkan klip `Salat`; jalurnya dibuang dari klip lain (`lean_clips`). Di kerumunan jari ikut telapak. `siku` adalah tulang bantu: setengah tekuk lengan bawah, supaya siku yang terlipat tidak mengempis.
- `kaki` (telanjang, jarinya menekuk di lantai saat sujud) dan `sepatu` adalah simpul terpisah; hanya satu yang tampil (`partsFor` di `src/game/render/people/parts.ts`).
- 34 klip. `Salat` (dua rakaat, 37,7 detik) menggantikan Qiyam, Ruku, Sujud dan Julus; daftar gerakan dan detiknya di `src/game/data/salat.ts`. Untuk tahap 4: `IdleL` dan `WalkL` (lansia), `Push`, `PushR`, `PushIdle` (mendorong kursi roda). Sikap lansia (`ELDER`) harus sama dengan `ELDER_POSE` di `src/game/render/people/Figures.tsx`, karena tongkat dibuat tegak pada sikap itu.
- Memeriksa hasil di game: `?spawn=0,60&barisan=1` menampilkan tiap jenis jamaah dan tiap gerakannya berjajar di Mataf.

## Kursi roda: `build_tahap4.py`

`python build_tahap4.py <OUT>` menulis `kursi_roda.glb` (`kursi_roda_lod0..2`); salin ke `public/assets/characters/` dan kompres (`characters/kursi_roda.glb`). Letak dudukan dan gagang harus cocok dengan klip `Sit` dan `Push`.

## Ka'bah, Hijr Ismail, Maqam Ibrahim, lampu awal tawaf: `build_tahap1.py`

Keempat sudut Ka'bah (`KAABA_CORNERS`), lebar rata-rata dan tingginya dibaca skrip langsung dari `src/game/config/world.ts`; tiap dinding punya bingkainya sendiri (`edge_frame`) karena panjangnya berbeda. Ubah ukuran di `world.ts`, lalu jalankan ulang skrip.

`python build_tahap1.py <OUT>` (bpy, numpy, Pillow; beberapa detik), atau `blender --background --factory-startup --python build_tahap1.py -- <OUT>`. Menulis `kaaba.glb`, `kaaba.blend` dan teksturnya. Salin GLB ke `public/assets/buildings/`, lalu `bun tools/assets/compress_minifig.mjs buildings/kaaba.glb` dan `bun test src/game/render/kaabaModel.test.ts`.

- Simpul: `kaaba_lod0..2`, `maqam_lod0..2`, `lampu_tawaf`. Bahan: `kain`, `ornamen`, `kaligrafi`, `marmer`, `kaca`, `lampu_hijau`.
- `asetlib.py`: alat bersama untuk tahap berikutnya (bentuk, atlas warna/normal/ORM, ekspor).

## Mataf dan bangunan Masjidil Haram: `build_tahap2.py`

`python build_tahap2.py <OUT>` menulis `masjid.glb`; salin dan kompres seperti di atas (`buildings/masjid.glb`), lalu `bun test src/game/render/haram/masjidModel.test.ts`.

- Modul, masing-masing `_lod0..2`: `tiang`, `tiang_kotak`, `tiang2` (ketiganya dari Rhino), `lengkung`, `lengkung2`, `pagar`, `bola`, `lentera`, `fasad`, `menara89`, `menara137`, `kubah`, `kubah_putih`. Ditambah `lantai_mataf`, yang dipotong pada `MATAF_POLY` di `src/game/config/haram.ts`; jalankan ulang skrip bila poligon itu berubah.
- `lengkung2` (lengkung besar lantai atas yang menghadap Mataf) berbentang 15,1 m = `RING.module` di `src/game/config/haram.ts` (`BAY2` di skrip); ubah keduanya bersama.
- Penataan: `src/game/render/haram/modules.ts`. Pemilihan tingkat detail per benda: `InstLod.tsx`.

## Mas'a: `build_tahap3.py`

`python build_tahap3.py <OUT> [--cepat]` menulis `masaa.glb` (bentuk utamanya dari `tools/rhino/out/interior_masaa_*.json`, cahayanya dihitung Cycles ke warna titik); salin dan kompres (`buildings/masaa.glb --ringkas`), lalu `bun test src/game/render/haram/masaaModel.test.ts`.

- Modul `_lod0..2`: `bukit_safa`, `bukit_marwah`, `cincin_safa`, `tiang_masaa`, `plafon`, `dinding`, `dinding_marwah`, `ambang`, `lampu_masaa`, `pembatas`, `lampu_hijau`, `tanda_hijau`, `zamzam`. Ditambah `lantai_masaa` (koordinat dunia, dari `MASAA` di `src/game/config/world.ts`; jalankan ulang bila angka itu berubah).
- Penataan: `src/game/render/haram/masaaModules.ts`; tabrakan: `src/game/render/Masaa.tsx`.
- Tinggi ruang `H = 11,75` di skrip harus sama dengan `CEIL_H` di `masaaModules.ts` (diuji). Tekstur dinding digambar untuk 9,6 m (`H0`); di atasnya jalur polos.

## Abraj Al-Bait: `build_abraj.py`

`python build_abraj.py <OUT>` (±2 menit; memotret ubin tekstur dengan Cycles) membaca `src/game/data/abrajOsm.ts` dan menulis `abraj.glb`; salin dan kompres (`buildings/abraj.glb`), lalu `bun test src/game/render/abrajModel.test.ts`. Isi: `badan_podium`, `badan_barat`, `badan_timur`, `badan_jam` (koordinat dunia), `kepala_lod0..2` (Menara Jam di atas 356 m), `gapura_lod0..2`, `petak_lod0..2`, `sayap_lod0..2`. Tingkat terjauh `petak` dan `sayap` adalah satu bidang bertekstur. `--ubin` hanya membuat teksturnya.

## Adegan video: `render_video.py`

Dipakai `video/` (lihat `video/README.md`). Memakai `manusia.blend` dan Cycles CPU, sekitar 7 detik per bingkai 960×540.

## Arsip gaya balok: `build_minifig.py`, `build_kaaba.py`, `build_haram_gates.py`, `build_nabawi_gate.py`, `build_brick_library.py`

Tidak lagi dipakai game; keterangannya di bawah disimpan sebagai catatan.

## Arsip: `build_minifig.py`
Membuat `minifig.glb`: karakter gaya mainan balok dengan semua busana dan aksesori sebagai simpul, rangka sendi mainan (hips, torso, head, arm_L/R, leg_L/R, skirt) dan seluruh klip animasi. Tidak perlu berkas bahan apa pun.
```
blender --background --factory-startup --python build_minifig.py -- <folder_keluaran> [preview]
```
Dengan `preview`, skrip juga merender gambar tiap peran dan pose. Salin `minifig.glb` ke `public/assets/characters/`. Argumen kedua `minum` merender klip `Drink` (gelas `cup` di tangan kanan). Setelah menyalin, jalankan `bun tools/assets/build_crowd_lod.mjs` lalu `bun tools/assets/compress_minifig.mjs`.
Bahan bernama `skin, hair, hijab, torso, armU_L, armU_R, armLo, hip, leg, foot, cloth, vest, flag` diwarnai ulang oleh game.

## Ka'bah V2 dari balok: `build_kaaba.py`
Membuat `kaaba.glb`: dinding kiswah dari balok hitam berselang-seling, sabuk dan pelat emas tanpa tulisan, pintu emas polos, syadzarwan, Mizab, Rukun Yamani, Hajar Aswad dalam bingkai perak, dan dinding Hijr Ismail. Hanya muka luar balok yang dibuat (10 segitiga per balok), jadi sekitar 14 ribu segitiga.
```
blender --background --factory-startup --python build_kaaba.py -- <folder_keluaran_mutlak> [preview]
```
Salin `kaaba.glb` ke `public/assets/buildings/`, lalu kompres: `bun tools/assets/compress_minifig.mjs buildings/kaaba.glb`. Ukuran di skrip harus sama dengan `KAABA` dan `HIJR` di `src/game/config/world.ts` (dijaga uji `render/kaabaModel.test.ts`).

## Empat gerbang utama Masjidil Haram: `build_haram_gates.py`
Membuat `gate_abdulaziz.glb`, `gate_fahd.glb`, `gate_abdullah.glb` dan `gate_salam.glb`: portal gaya balok mainan (pilar, lengkung berundak, pita gelap-terang, jendela berundak, gerigi), tanpa tulisan dan tanpa tekstur. Sumbu: x sepanjang dinding, +z ke luar bangunan.
```
blender --background --factory-startup --python build_haram_gates.py -- <folder_keluaran_mutlak> [preview]
```
Salin keempat berkas ke `public/assets/buildings/`, lalu kompres satu per satu: `bun tools/assets/compress_minifig.mjs buildings/gate_<id>.glb`. Tabel `GATES` di skrip harus sama dengan `GATE_SPECS` di `src/game/config/haramGates.ts` (dijaga uji `render/gateModels.test.ts`).

## Arsip: `build_characters.py` (manusia realistis, tidak lagi dipakai)


`build_characters.py` membuat karakter ber-rig lengkap dengan klip animasi lalu mengekspornya ke GLB. Diuji dengan Blender 5.2.1 LTS tanpa antarmuka.

## Bahan
- Tubuh dan wajah: **Human Base Meshes v1.4.1** dari Blender Foundation, lisensi **CC0**.
  Unduh dari https://download.blender.org/demo/asset-bundles/human-base-meshes/ dan ekstrak.
- Busana (izar, rida', gamis, abaya, hijab, kemeja, celana, rompi), rambut, janggut, sandal, bendera, rangka, bobot dan seluruh animasi dibuat oleh skrip.

## Menjalankan
```
blender --background human_base_meshes_bundle.blend --python build_characters.py -- <siapa> <folder_keluaran> [preview]
```
`<siapa>`: `male_ihram`, `female_hijab`, `tourleader`, `mutawwif`, `male_pilgrim`, `female_pilgrim`.
Tiap karakter menghasilkan `<siapa>.glb` (LOD0) dan `<siapa>_lod1.glb` (LOD1). Dengan `preview`, skrip juga merender gambar depan, samping, belakang, wajah, dan duduk.

## Isi tiap GLB
- Rangka humanoid 19 tulang: hips, spine, chest, neck, head, shoulder/upper_arm/forearm/hand, thigh/shin/foot (kiri dan kanan).
- 17 klip: Idle, Wait, Walk, Jog, CarryBag, TurnLeft, TurnRight, Talk, Point, Wave, RaiseFlag, Sit, StandUp, BoardBus, Ruku, Sujud, Julus.
- Bahan bernama `skin`, `hair`, `cloth`, `cloth2`, `hijab`, `vest`, `flag`, `acc` supaya permainan bisa mewarnai ulang.
- Simpul yang bisa ditampilkan atau disembunyikan: `rida` / `rida_idtiba`, `beard`, `bag`, `idcard`, `lanyard`, `vest`, `flag`, `flag_pole`.

Salin hasilnya ke `public/assets/characters/` (lihat struktur di sana).

## Model rambut

Simpul rambut pria: `hair` (ikal), `hair_short` (pendek rapi), `hair_medium` (sedang). Botak tidak punya simpul. Argumen kedua `hair` hanya merender enam pratinjau rambut (`prev_minifig_hair_short_*`, `prev_minifig_hair_medium_*`, `prev_minifig_bald_*`), lalu tetap mengekspor GLB.

## Model hijab

Simpul hijab: `hijab_short`, `hijab`, `hijab_long` (fungsi `hood()` dan `drape(levels)`). Argumen kedua `hijab` hanya merender pratinjau `prev_minifig_hijab_short_*` dan `prev_minifig_hijab_long_*`, lalu tetap mengekspor GLB.

## Kepala bulat

Kepala adalah bola polos (`HC`, `HRAD`); tidak ada lagi wajah tercetak maupun simpul wajah. Argumen kedua `head` merender kepala dengan tiap model rambut dan hijab.

## Masyair: `build_tahap5.py`

`python tools/data_masyair.py [folder simpanan]` (pyarrow, shapely, numpy; butuh internet) menulis denah `src/game/data/masyairOsm.ts`. `python build_tahap5.py <OUT>` membaca garis kaki Jabal Rahmah dari sana dan menulis `masyair.glb`; salin, kompres (`buildings/masyair.glb`), lalu `bun test src/game/render/masyair`.

- Penataan: `src/game/render/masyair/modules.ts`; tabrakan dan pemasangan: `Masyair.tsx`.
- Batas jalan tiap kawasan: `HAJI_BOUNDS` di `src/game/data/haji.ts`. Uji `masyairModel.test.ts` memastikan rute misi tidak menembus tenda, kolom, bak jumrah, atau bukit.

## Madinah dan layanan: `build_tahap6_nabawi.py`, `build_tahap6_layanan.py`

`python build_tahap6_nabawi.py <OUT>` menulis `nabawi.glb` (Masjid Nabawi dan Masjid Bir Ali); `python build_tahap6_layanan.py <OUT>` menulis `layanan.glb` (bus, mobil, hotel, bandara, pohon kurma, perabot). Salin ke `public/assets/buildings/`, lalu `bun tools/assets/compress_minifig.mjs buildings/nabawi.glb` dan `buildings/layanan.glb`.

- Penataan: `src/game/render/madinah/nabawiModules.ts` dan `src/game/render/transit/layananModules.ts`; pemasangan: `Nabawi.tsx`, `BirAli.tsx`, `City.tsx`, `Airport.tsx`, `transit/Props.tsx`.
- Modul bertingkat detail (`_lod0..2`) digambar `InstLod`; benda dalam ruangan (satu tingkat) digambar `Prop` atau `PropInst`. Warna sofa dan koper dikalikan dari bahan `polos`.
- Bus dan mobil menghadap −x, pintu bus di sisi −z. Jendela hotel memakai bahan `jendela_hotel` supaya menyala pada malam hari.
- Gerbang Masjid Nabawi: `gerbang_besar(lod, doors, domes)` membuat `nb_gerbang5`, `nb_gerbang3` dan `nb_gerbang_fahd` (muka gerbang 6 m di luar garis dinding, pintu 3 × 6 m tiap 6 m, dua menara pintu); `nb_eskalator` bangunan eskalator 15 × 9 m yang diskala ke tapaknya di peta.
- Pelataran Masjid Nabawi: `nb_layanan` bangunan layanan 15 × 15 × 7 m yang diskala ke tapaknya di peta; `nb_pilar` pilar gerbang pagar.
- Uji `tahap6Model.test.ts` memeriksa tingkat detail, ukuran bersumber, dan rute misi yang bebas dari tiang; `nabawiPlan.test.ts` memeriksa denah (luas, kisi 6 m, jumlah tiang, petak kubah, pintu, atap).
- Bagian dalam Masjid Nabawi (tiang, lengkung, plafon, kubah, mihrab, mimbar, pagar kamar makam) dibuat terpisah: lihat `build_nabawi_dalam.py` di bawah. `kubah_geser` di sini hanya cangkang luarnya.

## Masjid Quba: `build_quba.py`

1. `bun tools/blender/quba_tata.ts` menulis letak semua modul (dari `src/game/render/madinah/qubaModules.ts`) ke `tools/rhino/out/quba_tata.json`.
2. `blender --background --python tools/blender/build_quba.py -- <OUT>` (`--cepat` untuk mencoba, `--foto` menyimpan susunannya) membaca `tools/rhino/out/interior_qb_*.json`,
   menyusun seluruh masjid, menghitung cahaya (Cycles) ke warna titik tiap modul, lalu menulis `quba.glb`. Perlu Pillow di Python milik Blender.
3. Salin ke `public/assets/buildings/`, `bun tools/assets/compress_minifig.mjs buildings/quba.glb`, lalu `bun test src/game/render/madinah/qubaModel.test.ts`.

Letak modul, dinding, tabrakan, tes dan bake memakai satu daftar yang sama, jadi memindahkan tiang cukup di `src/game/config/quba.ts`.

## Bagian dalam Masjid Nabawi: `build_nabawi_dalam.py`

Langkahnya sama dengan Masjid Quba: `bun tools/blender/nabawi_tata.ts`, lalu `build_nabawi_dalam.py -- <OUT>` (`--cepat` untuk mencoba), salin `nabawi_dalam.glb`, jalankan
`bun tools/assets/compress_minifig.mjs buildings/nabawi_dalam.glb --ringkas` dan `bun test src/game/render/madinah/nabawiDalam.test.ts`. Cahaya dihitung di seluruh bagian Utsmani dan satu contoh petak kubah geser.

## Lift, tangga dan eskalator Masjidil Haram: `build_vertikal_haram.py`

`blender --background --python tools/blender/build_vertikal_haram.py -- <OUT>` membaca `tools/rhino/out/interior_vt_*.json` dan menulis `vertikal_haram.glb`. Salin ke `public/assets/buildings/`,
`bun tools/assets/compress_minifig.mjs buildings/vertikal_haram.glb --ringkas`, lalu `bun test src/game/render/haram/vertikalModel.test.ts`. Penataannya di `src/game/data/haramVertikal.ts`.

## Fasad luar Masjidil Haram: `build_fasad_haram.py`

`python tools/blender/build_fasad_haram.py <OUT>` (modul `bpy` dari pip, Pillow, numpy; `--cepat` hanya memotret modulnya) menulis `fasad_haram.glb`. Salin ke `public/assets/buildings/`, jalankan
`bun tools/assets/compress_minifig.mjs buildings/fasad_haram.glb --ringkas`, lalu `bun test src/game/render/haram/fasadModules.test.ts`. Penataannya di `src/game/render/haram/fasadModules.ts`. Tingkat detail jauh memakai potret modulnya sendiri.

## Lantai atap Masjidil Haram: `build_atap_haram.py`

Langkahnya sama dengan lift dan tangga: membaca `tools/rhino/out/interior_at_*.json`, menulis `atap_haram.glb`, lalu dikompres dengan `--ringkas`. Uji: `bun test src/game/config/atap.test.ts`. Penataannya di `src/game/data/haramAtap.ts`.

## Ornamen dari Rhino: `tools/rhino/ornamen.py`

`pip install rhino3dm && python tools/rhino/ornamen.py` menulis `ornamen.3dm` dan `ornamen.json`. Rhino tidak perlu terpasang. Untuk mengubah ornamen di Rhino atau Grasshopper: buka `ornamen.3dm`, ubah kurvanya tanpa mengganti nama lapisan (`girih`, `roset`, `lengkung`, `pucuk`, `kubah`), simpan, jalankan `python tools/rhino/ornamen.py --baca`, lalu buat ulang `masjid.glb` dengan `build_tahap2.py`.

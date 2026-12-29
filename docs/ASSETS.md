# Daftar aset 3D yang perlu dibuat

Format: GLB (glTF 2.0), satuan meter, +Y ke atas, pivot di lantai. Bangunan di `public/assets/buildings/`, karakter di `public/assets/characters/`. Ukuran: `UKURAN.md`; lisensi: `LISENSI-ASET.md`.
Kolom "Sekarang" adalah aset sementara di kode.

## Fase 1–2: Masjidil Haram

| Aset | Sekarang | Yang dibutuhkan |
|---|---|---|
| Ka'bah | `kaaba.glb` (`build_tahap1.py`), tiga tingkat detail | kaligrafi yang sudah diperiksa |
| Hajar Aswad | `kaaba.glb` (`build_tahap1.py`), tiga tingkat detail | pencocokan ukuran dengan denah |
| Hijr Ismail | `kaaba.glb` (`build_tahap1.py`), tiga tingkat detail | pencocokan ukuran dengan denah |
| Maqam Ibrahim | `kaaba.glb` (`build_tahap1.py`), tiga tingkat detail | pencocokan ukuran dengan denah |
| Lantai mataf | `masjid.glb` (`build_tahap2.py`) | pencocokan dengan denah atau BIM |
| Serambi dan lantai atas | `masjid.glb` (`build_tahap2.py`) | pencocokan dengan denah atau BIM |
| Menara | `masjid.glb` (`build_tahap2.py`) | pencocokan dengan denah atau BIM |
| Gerbang utama | celah di serambi | Raja Abdul Aziz, Raja Fahd, Al-Umrah, Al-Fath, As-Salam |
| Mas'a (Safa–Marwah) | `masaa.glb` (`build_tahap3.py`), satu lantai, lebar 40 m, miring sesuai OSM | pencocokan dengan denah atau BIM: empat lantai, tanjakan ke bukit |
| Masyair (Mina, Arafah, Muzdalifah, Jamarat) | `masyair.glb` (`build_tahap5.py`), denah OSM | foto acuan jumrah dan papan batas; lantai atas jembatan yang bisa dijelajahi |
| Masjid Nabawi (luar), Bir Ali | `nabawi_luar.glb` (`build_nabawi_luar.py`: dinding, gerbang, menara), `nabawi.glb` (`build_tahap6_nabawi.py`: kubah, payung, pagar, layanan, Bir Ali) | kaligrafi pintu, foto acuan Kubah Hijau |
| Masjid Nabawi (dalam) | `nabawi_dalam.glb` (`build_nabawi_dalam.py`, NURBS dari `tools/rhino/interior.py`), tiga tingkat detail | kaligrafi yang sudah diperiksa; gambar kerja untuk ukuran mihrab, mimbar, mukabbariyah dan pagar kamar makam |
| Masjid Quba | `quba.glb` (`build_quba.py`, NURBS dari `tools/rhino/interior.py`), 22 modul, tiga tingkat detail | kaligrafi yang sudah diperiksa; gambar kerja arsitek untuk jumlah kubah kecil dan atap utara |
| Bus, hotel, bandara, kurma, perabot | `layanan.glb` (`build_tahap6_layanan.py`) | foto acuan aula bandara; kamar mandi hotel masih bentuk sederhana |
| Tempat minum Zamzam | meja dengan empat tabung | dispenser dan rak gelas |
| Papan penunjuk | papan teks dari canvas (Safa, Marwah, Zamzam) | signage berbahasa Arab/Inggris |

## Karakter

| Aset | Sekarang | Yang dibutuhkan |
|---|---|---|
| Jamaah pria berihram | bentuk dasar + ayunan kaki/lengan (`Character.tsx`) | model ber-rig humanoid; animasi diam, jalan, lari kecil, angkat tangan |
| Jamaah wanita | belum ada (hanya NPC kerucut) | model ber-rig dengan busana muslimah |
| NPC jamaah | silinder + bola (instancing) | 4–6 variasi low-poly dengan LOD |
| Petugas, pembimbing | belum ada | model ber-rig |

## Fase 3 ke atas

Menara Jam dan Abraj Al-Bait (sekarang siluet balok), hotel Jabal Omar, lobi dan kamar hotel, bus, taksi, jalan, terowongan, Masjid Nabawi dengan Kubah Hijau dan payung, Qiblatain, kawasan Uhud, tenda Mina, Jamarat, Arafah, Jabal Rahmah, Muzdalifah.

## Mengganti aset sementara

1. Ekspor dari Blender sebagai GLB, terapkan skala dan rotasi.
2. Simpan di `public/models/nama.glb`.
3. Di komponen terkait (`render/Kaaba.tsx`, `render/Character.tsx`), ganti mesh dengan `useGLTF('/models/nama.glb')` dari `@react-three/drei`.
4. Biarkan collider Rapier apa adanya; ukurannya diambil dari `config/world.ts`, bukan dari mesh.


## Karakter GLB

`public/assets/characters/minifig.glb` (pemain dan tokoh) dan `minifig_crowd.glb` (kerumunan): manusia berproporsi nyata tanpa wajah, dibuat seluruhnya oleh `tools/blender/build_human.py` tanpa aset pihak ketiga. Untuk mengganti dengan karakter buatan seniman, pertahankan nama klip, bahan, simpul dan tulang (lihat `render/people/parts.ts` dan `tools/blender/README.md`), tanpa ciri wajah, dan tinggi 1,68 m.

## Masjidil Haram

Seluruh bangunan dibangkitkan dari poligon OpenStreetMap di `config/haram.ts` dan tekstur kanvas di `render/textures.ts`. Yang layak diganti model GLB lebih dulu: satu modul tiang dan lengkung serambi, satu modul gerbang utama, dua ragam menara.

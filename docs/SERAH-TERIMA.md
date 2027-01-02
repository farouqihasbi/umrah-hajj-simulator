# Serah terima antarsesi (2026-12-27)

Baca `CLAUDE.md` dulu, lalu berkas ini. Rincian tiap tahap ada di `docs/CATATAN-PENGEMBANGAN.md`.

## Posisi terakhir

- **Tayang** di simulator.kloterin.id: `main`, termasuk isi Perluasan Raja Abdullah (kedua lantai), tangga luar Pintu 78/80 yang baru, tembok batu lubang tangga basemen, dan Jembatan Ajyad, tangga kiri Gerbang 1, fasad dan tujuh gerbang tiga lengkung, pegangan tangan tangga basemen, 13 menara baru, Bab Ajyad (Pintu 3) dengan tiga pintu di lantai atas, fasad Mas'a, jalur kedua Jembatan Ajyad, fasad Perluasan Raja Abdullah, ramp Syubaikah, muka Gerbang Raja Abdullah, bangunan di atas atap Perluasan Raja Abdullah, ujung Safa yang membulat, tempat minum bermotif bintang di pelataran Gerbang Raja Fahd, jembatan pendek dari jalur Ajyad ke lantai atas, marmer dinding dan tiga kubah atap yang baru, dinding lengkung besar di sekeliling Mataf, isi atap masjid lama, serta bangunan kompleks bertingkat di utara (tahap 1, hanya dilihat).
- **Berikutnya**, menunggu pilihan pemilik (`docs/RISET-TANGGA.md`): tangga di kanan Gerbang Raja Abdulaziz (belum pasti ada). Foto dekat tangga basemen belum ditemukan.
- **Belum sesuai gambar pemilik (F11)**, urutan usulan: rincian kompleks utara (daftar di `docs/RISET-FASAD.md`, "Aturan acuan"). **Aturan pemilik**: bangunan yang sudah ada mengikuti aslinya, yang belum ada mengikuti F11 (gambar rencana).
- **Menunggu persetujuan**: cabang `claude/gerbang-besar`, empat gerbang besar Masjidil Haram menurut foto asli (bagian "Gerbang besar menurut foto" di `docs/CATATAN-PENGEMBANGAN.md`). Cabang `claude/genggaman` sudah tayang: tangan menggenggam tongkat, kursi roda, koper dan bendera, gerak berjalan dan berlari, bentuk badan, dan kain yang mengayun (bagian "Tangan menggenggam", "Gerak berjalan" dan "Badan, lari dan kain yang mengayun" di `docs/CATATAN-PENGEMBANGAN.md`). Atap Masjidil Haram sudah tayang (PR 52; 91 persen, sementara). Lantai atas Masjidil Haram sudah tayang (PR 51; 90 persen, sementara). Mezanin Masjidil Haram sudah tayang (PR 50). Jari tangan dari SubD/NURBS dan sedekap kerumunan (bagian terakhir `docs/CATATAN-PENGEMBANGAN.md`) sudah tayang. Kain ihram dari SubD/NURBS (bagian terakhir `docs/CATATAN-PENGEMBANGAN.md`) sudah tayang. Lantai dasar Masjidil Haram sudah tayang (PR 48; 86 persen, sementara). Raudhah putaran keempat sudah tayang (PR 49; 90 persen, sementara). Kerudung dari SubD/NURBS dan jamaah yang lebih banyak (bagian terakhir `docs/CATATAN-PENGEMBANGAN.md`) sudah tayang. Lorong lantai Mataf sudah tayang (PR 47; 79 persen). Muqarnas kepala tiang Masjidil Haram sudah tayang. Tangga gerbang dan ruang lega Masjid Nabawi sudah tayang (PR 46). Lobi hotel Makkah dan Madinah yang lebih ramai sudah tayang (PR 45). Stasiun dan kereta cepat yang lebih ramai sudah tayang (PR 44). Muqarnas gerbang dan menara Masjid Quba, pendentif kubah sayap Raja Fahd, dan konsol balkon menara Masjidil Haram (bagian terakhir `docs/CATATAN-PENGEMBANGAN.md`) sudah tayang. Ruang dalam Masjid Quba dengan ukiran NURBS (bagian terakhir `docs/CATATAN-PENGEMBANGAN.md`) sudah tayang. Sisi melengkung luar dari batu kelabu muda (76 persen) sudah tayang. Muka luar Mas'a, ujung Safa dan ujung Marwah (71 persen menurut `docs/KEMIRIPAN-HARAM.md`) sudah tayang. Lorong di balik dinding Mataf (65 persen) tanpa tangga teras barat dan ramp ruang salat barat, serta muka luar Masjid Quba menurut 31 gambar pemilik, sudah tayang. Bandara dan bus yang lebih ramai sudah tayang (PR 43). Dinding sekeliling Mataf (57 persen menurut `docs/KEMIRIPAN-HARAM.md`, yang juga memuat urutan tahap Masjidil Haram berikutnya dan dua keputusan yang ditunggu dari pemilik) dan Raudhah putaran ketiga (91 persen, sementara) sudah tayang. Peringanan permainan di HP sudah tayang (PR 42; FPS di HP sungguhan belum diuji). Film pembuka tiap bab sudah tayang (PR 41). Raudhah menurut gambar pemilik sudah tayang (PR 36; daftar kemiripan `docs/KEMIRIPAN-RAUDHAH.md`, kaligrafi menunggu berkas dari pemilik). Halaman pembuka versi 2 sudah tayang (PR 38). Pintu agung, perbaikan gerbang, dan suara adzan sudah tayang. Masjid Nabawi (luar, ruang dalam, dan semua kubah) sudah tayang. **Target pemilik**: kemiripan 95 persen, dinilai di `docs/KEMIRIPAN-NABAWI.md`. Belokan gedung kompleks utara sudah tayang. Warna dan lengkung tiga kubah sudah tayang. Kompleks utara tahap 2 beserta dua menara besar (hanya bersumber gambar pemilik, `docs/RISET-MENARA.md`) sudah tayang.
- **Setelah itu**: Masjidil Haram disempurnakan per lantai dari bawah ke atas (permintaan pemilik 2027-01-01), satu lantai satu cabang; kelimanya sudah tayang (urutannya di `docs/KEMIRIPAN-HARAM.md`). Jamaah di ruang salat Masjid Nabawi sudah ditambah.
- Cabang `claude/interior-plafon-lantai` dan `claude/interior-kepala-tiang` sudah usang: jangan digabung.

## Cara kerja

- Satu tahap satu cabang. Laporan ke pemilik: bahasa Indonesia sehari-hari yang sopan, pendek, dengan hasil dan kekurangannya.
- Akun lain milik pemilik juga mendorong ke `main`: selalu `git fetch origin main` dan periksa sebelum menggabungkan.
- Menayangkan berarti mendorong ke `main`; Vercel membangunnya sendiri. Cabang lain menjadi versi uji.
- Langkah misi jangan ditambah atau dikurangi: simpanan pemain memakai nomor langkah.
- Model berbayar dan foto acuan hanya untuk melihat bentuk. Jangan menyalin mesh, tekstur, gambar atau kaligrafinya.
- Alat uji di Chrome: `tools/browser-test/haram/README.md`.

## Peta kode (graphify)

Hasilnya tidak ikut ke Git. Bangun ulang di mesin baru, sekitar setengah menit dan tanpa biaya model:

```bash
pip install graphifyy
graphify update .
graphify query "bagaimana isi Perluasan Raja Abdullah digambar"
graphify explain "InstLod()"
```

Simpul yang paling banyak dipakai: `useGame` (`state/store.ts`), `InstLod()` (`render/haram/InstLod.tsx`), `inPoly()` dan `Pt` (`config/haram.ts`).

| Bagian | Berkas |
|---|---|
| Denah Perluasan Raja Abdullah | `config/perluasanDasar.ts`, `config/perluasan.ts`, `data/perluasan.ts` |
| Isi ruangnya | `config/perluasanSalat.ts`, `data/perluasanIsi.ts`, `data/perluasanJamaah.ts`, `render/haram/PerluasanIsi.tsx` |
| Yang tidak perlu digambar | `lewatBukaan`, `diLuarUtara`, `lewatPintu`, `dibalikPerluasan` di `config/perluasan.ts` |
| Terlihat antarlantai | `lewatRuangKosong` di `config/perluasan.ts` |
| Titik jalur lantai atas | `kaAtas` di `config/perluasanDasar.ts` |
| Navigasi dan penghalang | `data/haramNav.ts`, `data/haramObstacles.ts`, `data/haramFacilities.ts` |

## Yang masih ditunggu dari pemilik

FPS di laptop dan HP sungguhan; tinjauan pembimbing (`docs/TINJAUAN.md`); berkas kaligrafi yang sudah diperiksa; tinjauan pembimbing atas dua rekaman adzan (`docs/LISENSI-ASET.md`); pilihan LICENSE.

# Serah terima antarsesi (2026-12-27)

Baca `CLAUDE.md` dulu, lalu berkas ini. Rincian tiap tahap ada di `docs/CATATAN-PENGEMBANGAN.md`.

## Posisi terakhir

- **Tayang** di manasik.kloterin.id: `main`, termasuk isi Perluasan Raja Abdullah (kedua lantai), tangga luar Pintu 78/80 yang baru, tembok batu lubang tangga basemen, dan Jembatan Ajyad.
- **Menunggu persetujuan pemilik, belum boleh digabung ke `main`**: cabang `claude/tangga-gerbang-1` (tangga di kiri Gerbang Raja Abdulaziz), lalu `claude/fasad-haram` (fasad dan gerbang baru), lalu `claude/pegangan-basemen`; masing-masing dibuat di atas yang sebelumnya.
- **Berikutnya**, menunggu pilihan pemilik (`docs/RISET-TANGGA.md`): tangga di kanan Gerbang Raja Abdulaziz (belum pasti ada), ramp Syubaikah, jalur kedua Jembatan Ajyad. Foto dekat tangga basemen belum ditemukan.
- **Sisa fasad** (`docs/RISET-FASAD.md`): sisi timur Mas'a, Perluasan Raja Abdullah, Bab Ajyad dan menara.
- **Setelah itu**: sisa Masjidil Haram, lalu Madinah.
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

FPS di laptop dan HP sungguhan; tinjauan pembimbing (`docs/TINJAUAN.md`); berkas kaligrafi yang sudah diperiksa; keputusan waktu salat dan adzan; pilihan LICENSE.

# Simpanan asli untuk uji migrasi

Tiap folder berisi isi `localStorage` (kunci `umrah-hajj-sim-v4`) yang ditulis permainan itu sendiri pada satu versi
skema simpanan, lewat Chrome headless dengan profil sementara (karakter bawaan, bukan data pemain sungguhan):

- `saves-v1/` — build `d17c4e8` (sebelum V11). Rinciannya di `saves-v1/README.md`.
- `saves-v2/` — build V11 fase 4 (`e001ee0`): data belajar dan pengaturan suara, urutan Madinah lama.
- `saves-v3/` — build `beaec3a`: urutan Madinah baru (Masjid Nabawi, lalu Ziarah).

Skema sekarang versi 4 (data rombongan NPC). Uji `partySave.test.ts` dan `state/store.migrate.test.ts` membaca semua
berkas `.json` di ketiga folder. Untuk menambahkan simpanan Anda sendiri, ikuti langkah di `saves-v1/README.md` dan
taruh berkasnya di folder yang sesuai dengan versinya (angka `version` di dalam berkas).

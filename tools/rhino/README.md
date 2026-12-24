# Aset dari Rhino 9 dan Grasshopper

| Berkas | Isi |
|---|---|
| `lengkungan.json` | Semua ukuran lengkungan (meter). Ini satu-satunya tempat mengubah angka |
| `lengkungan.py` | Bentuknya, Python 3 dengan RhinoCommon. Isinya sama dengan komponen di `lengkungan.gh` |
| `jalankan_lengkungan.py` | Menyusun definisi Grasshopper 1, menghitung, lalu menulis `out/` |
| `lengkungan.gh` | Hasil susunan itu: sembilan slider dan satu komponen Python 3. Bisa dibuka dan digeser |
| `out/*.json`, `out/*.3dm` | Kisi titik untuk Blender, dan permukaan NURBS untuk dilihat di Rhino |
| `ornamen.*` | Kurva ornamen terdahulu, dibuat dengan rhino3dm tanpa Rhino |
| `interior.json`, `interior.py`, `jalankan_interior.py`, `interior.gh` | Modul interior Masjidil Haram (lengkungan riwaq, lengkung lorong, kapital, plafon, lampu gantung): ukuran, bentuk, penyusun definisi, dan hasilnya (tujuh belas slider, satu komponen Python 3) |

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

1. Ubah angka di `interior.json`. Tiap modul punya `jenis` (1 lengkungan, 2 plafon, 3 lampu gantung, 4 kapital); ukuran yang tidak ditulis dianggap 0.
   Angka yang mustahil (lengkung menabrak pelipit, panel plafon terlalu kecil) ditolak dengan pesan galat.
2. Buka Rhino 9 di Windows dan jalankan perintah `StartScriptServer` di Rhino (atau buka Rhino dengan `/runscript="_StartScriptServer"`), lalu di PowerShell:
   `& "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<folder repo>\tools\rhino\jalankan_interior.py"`
3. Lihat `out/laporan_interior.txt`: baris terakhir harus `SELESAI`. Hasilnya `out/interior_<modul>.json` (kisi titik tiga tingkat detail untuk Blender),
   `out/interior_<modul>.3dm` (permukaan NURBS untuk dilihat), dan `interior.gh`.
4. Blender: `python tools/blender/build_interior_haram.py <folder kerja>` (tambahkan `--cepat` untuk mencoba; tanpa itu bake cahaya memakai sampel penuh),
   lalu salin `interior_haram.glb` ke `public/assets/buildings/`.
5. `bun tools/assets/compress_minifig.mjs buildings/interior_haram.glb`, kemudian `bun test`. Test `interiorModel.test.ts` gagal bila `out/` belum
   dibuat ulang setelah angka diubah, atau bila ukuran modul tidak lagi cocok dengan kisi tiang (9 m dan 5 m) dan `LORONG` di `src/game/data/haramInterior.ts`.

`bentang` modul `riwaq` dan `plafon` harus sama dengan kisi tiang bangunan lama (9 m), `bentang` modul `riwaq5` dan `plafon5` sama dengan
kisi tiang sayap Raja Fahd (5 m, `FAHD.step` di `src/game/config/haram.ts`), dan `tinggi` semuanya sama dengan tinggi plafon lantai dasar (9 m).
`awal` modul `riwaq5` harus sama dengan `awal` modul `kapital`, karena kapitalnya dipakai bersama.

Diuji pada Rhino 9.2.26342, Grasshopper 1, 2026-12-24: lima modul, 115 permukaan. Grasshopper 2 belum dicoba.

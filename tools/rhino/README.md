# Aset dari Rhino 9 dan Grasshopper

| Berkas | Isi |
|---|---|
| `lengkungan.json` | Semua ukuran lengkungan (meter). Ini satu-satunya tempat mengubah angka |
| `lengkungan.py` | Bentuknya, Python 3 dengan RhinoCommon. Isinya sama dengan komponen di `lengkungan.gh` |
| `jalankan_lengkungan.py` | Menyusun definisi Grasshopper 1, menghitung, lalu menulis `out/` |
| `lengkungan.gh` | Hasil susunan itu: sembilan slider dan satu komponen Python 3. Bisa dibuka dan digeser |
| `out/*.json`, `out/*.3dm` | Kisi titik untuk Blender, dan permukaan NURBS untuk dilihat di Rhino |
| `ornamen.*` | Kurva ornamen terdahulu, dibuat dengan rhino3dm tanpa Rhino |

## Mengubah lengkungan

1. Ubah angka di `lengkungan.json`. Angka yang mustahil (misalnya puncak terlalu rendah) ditolak dengan pesan galat.
2. Buka Rhino 9 di Windows, lalu di PowerShell:
   `& "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<folder repo>\tools\rhino\jalankan_lengkungan.py"`
3. Lihat `out/laporan.txt`: baris terakhir harus `SELESAI`. Pertama kali bisa sekitar satu menit karena Rhino menyiapkan Python.
4. Blender: `python tools/blender/build_tahap2.py <folder kerja>` lalu salin `masjid.glb` ke `public/assets/buildings/`.
5. `bun tools/assets/compress_minifig.mjs buildings/masjid.glb`, kemudian `bun test`. Test gagal bila `out/` belum dibuat ulang setelah angka diubah.

`bentang` modul `lengkungan` harus sama dengan `BAY` di `src/game/render/haram/modules.ts` (5,6 m), dan `tinggi` sama dengan lantai teras (9,5 m).
`lengkungan_uji` hanya pembanding berukuran lain; tidak masuk ke GLB (lihat dengan `build_tahap2.py <folder> --uji`).

Diuji pada Rhino 9.2.26342, Grasshopper 1, 2026-12-23. Grasshopper 2 belum dicoba.

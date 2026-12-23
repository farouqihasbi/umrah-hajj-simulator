# Aset 3D

## Aset 3D
**Pembagian:** Blender untuk karakter, animasi, properti, bentuk sederhana, UV,
material, LOD, dan ekspor GLB. Rhino 9 + Grasshopper untuk lengkungan, kubah,
muqarnas, pola geometris, payung Nabawi, ramp Jamarat, sebaran tenda Mina, dan
kontur bukit.

**Rhino 9:**
- Cek versi terpasang dan dokumentasi resminya sebelum menulis skrip.
- Kamu tidak bisa mengoperasikan kanvas Grasshopper: tulis logika sebagai skrip
  Python 3 (RhinoCommon) di `tools/rhino/` beserta langkah menjalankannya.
- Parameter (bentang, tinggi, jumlah modul, jarak, dalam meter) di satu file JSON.
- Grasshopper 1 untuk alur utama; Grasshopper 2 dicoba di satu modul terpisah.
- Ekspor ke `tools/rhino/out/`, lalu skrip Blender memprosesnya sampai GLB.

**Aturan model:** skrip bisa dijalankan ulang; bentuk berulang memakai modul dan
instancing; 3 tingkat LOD; PBR dengan tekstur maksimal 1024 px; GLB terkompresi
meshopt; batas awal 30 ribu segitiga per model utama, 5 ribu per karakter, 300 ribu
per layar (sesuaikan setelah diukur). Aset buatan sendiri atau berlisensi bebas,
dicatat di `docs/LISENSI-ASET.md`.

# Video pembuka

Video 19 detik (1280×720, 24 fps, tanpa suara) yang dirangkai Remotion dari empat adegan Blender Cycles.

1. Tokoh: `cd tools/blender && python build_human.py <OUT>` menghasilkan `<OUT>/manusia.blend`.
2. Adegan: `python render_video.py <OUT>/manusia.blend <folder tekstur> <bingkai> <a|b|c|d> 0 107 1 75 6`.
   Folder tekstur ada di `video/tekstur`: `hizam.png`, `panel.png`, `pintu.png`: gambar kanvas dari `src/game/render/kiswah.ts` (hanya pola geometris, tanpa tulisan).
3. Satukan bingkai: `ffmpeg -framerate 24 -i <bingkai>/a_%04d.jpg -c:v libx264 -crf 15 -pix_fmt yuv420p video/public/a.mp4` (ulangi untuk b, c, d).
4. `cd video && npm i && npx remotion render Pembuka out/pembuka.mp4`; `npx remotion studio` untuk menyunting.

Semua tokoh tanpa wajah. Bangunan, gerak dan jumlah orang adalah ilustrasi, bukan replika resmi. Lisensi Remotion: gratis untuk tim sampai 3 orang, selebihnya perlu lisensi perusahaan.

Proyek ini juga berisi `HalamanLebar` dan `HalamanTegak`: film tanpa teks untuk halaman pembuka simulator. Bahannya dibuat lewat `tools/beranda/README.md`.

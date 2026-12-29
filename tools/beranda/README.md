# Gambar halaman pembuka

Semua gambar di `public/assets/beranda/v1` direkam dari dunia 3D simulator ini sendiri. Buat ulang bila bangunan yang terlihat berubah.

1. Salin repo ke folder sementara. Di salinannya, ubah `src/game/render/GameCanvas.tsx` (jangan digabung ke repo):
   - `frameloop="never"`, `antialias: true`, dan `preserveDrawingBuffer: true` di `<Canvas>`;
   - buang `<AutoQuality />` dan `<Irama />`;
   - tambah komponen di dalam `<Canvas>` yang menaruh `advance` ke `window.__adv` dan `useGame` ke `window.__game`.
2. `npx next build`, lalu sajikan `out/` di port 4200.
3. `node rekam.js putaran.json putaran`, `node rekam.js waktu.json waktu`, `node rekam.js tempat.json tempat` (butuh `playwright`).
4. `python3 gambar.py putaran waktu tempat` (butuh Pillow).
5. Naikkan nama folder `v1` di `src/game/data/beranda.ts`, `gambar.py`, `app/layout.tsx`, dan `vercel.json`, karena peramban menyimpan gambarnya setahun.

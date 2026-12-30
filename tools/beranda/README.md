# Gambar dan film halaman pembuka

Semua gambar di `public/assets/beranda/v2` dirender Blender Cycles dari geometri simulator ini sendiri, dengan tokoh tanpa wajah dari `tools/blender/build_human.py`. Filmnya dirangkai Remotion (`video/src/Halaman.tsx`). Buat ulang bila bangunan yang terlihat berubah. Di bawah ini `$K` adalah folder kerja di luar repo.

1. **Ambil dunianya.** Salin repo ke folder sementara, terapkan `salinan.patch` di salinan itu saja (jangan digabung ke repo), `npx next build`, lalu sajikan `out/` di port 4200. Jalankan `KERJA=$K node dump.js <nama> "<query>"` untuk `haram`, `masaa`, `birali`, `nabawi`, `arafah`, dan `mina` (query memakai kunci alat uji: `spawn`, `zone`, `mode`, `tod`).
2. **Siapkan tokoh.** `$K/orang/manusia.blend` dari `tools/blender/build_human.py`.
3. **Susun Masjidil Haram** (butuh `pip install bpy`): `python bangun.py $K haram $K/haram_siang.blend 0 .6 4200`, dan `haram_malam.blend` dengan sorot dan lampu yang lebih besar.
4. **Render.** `python rekam.py $K/haram_siang.blend $K/film <terbang|putaran> <lebar|tegak>`; `python waktu.py $K $K/foto <siang|malam>`; `python stil.py $K $K/foto birali masaa marwah nabawi2 arafah mina`. Ulangi dua yang terakhir dengan `--tegak` ke `$K/foto/tegak`. Tanpa kartu grafis semuanya sekitar tiga jam; gambar yang sudah ada dilewati `rekam.py`.
5. **Layar permainan** untuk bagian HP dan laptop: sajikan `out/` di port 4173, lalu `node layar.js $K/layar`.
6. **Pasang.** `python3 gambar.py $K`, lalu `bash film.sh $K` dan `cd video && npm i`.
   `npx remotion render HalamanLebar ../public/assets/beranda/v2/pembuka-lebar.mp4 --muted --crf 27 --x264-preset veryslow` (dan `HalamanTegak`).
7. Bila isinya diganti, naikkan nama folder `v2` di `src/game/data/beranda.ts`, `gambar.py`, `app/layout.tsx`, dan `vercel.json`, karena peramban menyimpannya setahun.

Bidang kaligrafi tetap berupa pola geometris dengan tanda "perlu aset kaligrafi". Papan nama melayang di permainan disembunyikan dari foto.

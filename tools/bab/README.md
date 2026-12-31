# Film pembuka bab

Enam belas film pendek (`public/assets/bab/v2`, delapan bab × mendatar dan tegak): dua adegan per bab, sekitar 7 detik, berulang tanpa sambungan, tanpa suara dan tanpa teks.
Gambarnya dirender Blender Cycles dari geometri simulator ini sendiri, dengan tokoh tanpa wajah dan penataan `tools/beranda`; dirangkai Remotion (`video/src/Bab.tsx`).
Di bawah ini `$K` adalah folder kerja di luar repo.

1. **Ambil dunianya** seperti `tools/beranda/README.md` langkah 1 (salinan repo, `salinan.patch`, port 4200), lalu `KERJA=$K node dump.js <nama> "<query>"`:

   | Nama | Query |
   |---|---|
   | bandara | `zone=med&mode=tibaMed&spawn=0,20&tod=pagi` |
   | nabawi | `zone=city&mode=madinahFree&spawn=-20,120&tod=pagi` |
   | raudhah | `zone=city&mode=madinahFree&spawn=14,-44&tod=siang` |
   | quba | `zone=city&mode=madinahFree&spawn=640,3110&tod=pagi` |
   | birali | `zone=birali&mode=madinahFree&spawn=0,40&tod=pagi` |
   | bus | `zone=bus&mode=tibaJed&spawn=0,0&tod=sore` |
   | makkah | `zone=makkah&mode=makkahFree&spawn=14,40&tod=sore` |
   | zlobby | `zone=zlobby&mode=zamzam&spawn=0,5&tod=siang` |
   | haram | `mode=free&spawn=20,40&tod=sore` |
   | masaa | `mode=free&spawn=122,20&tod=siang` |

   Bandara dan bus: sebelum `next build`, ubah `jumlahJalan` di `src/game/data/bandaraJamaah.ts` salinannya supaya selalu 0. Yang berjalan ditambahkan `film.py` sendiri.

2. **Tokoh**: `$K/orang/manusia.blend` dari `tools/blender/build_human.py` (butuh `bpy` dan `scikit-image`).
3. **Render** 23 atau 45 bingkai persegi per adegan: `python film.py $K $K/bab c1a c1b ... c8b`. `--coba` hanya bingkai awal dan akhir, kecil. Bingkai yang sudah ada dilewati. Tanpa kartu grafis semuanya sekitar tiga jam.
4. **Rangkai**: `cd video && npm ci`, lalu `bash tools/bab/film.sh $K` (atau beberapa bab saja: `film.sh $K c2 c8`).
5. Bila isinya diganti, naikkan nama folder `v2` di `src/game/data/filmBab.ts`, `film.sh` dan `vercel.json`, karena peramban menyimpannya setahun.

Dibuat ulang bila bangunan yang terlihat berubah. Bidang kaligrafi tetap pola tanpa huruf atau bertanda "perlu aset kaligrafi"; papan nama melayang disembunyikan.

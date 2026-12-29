# Penayangan

Situs berupa berkas statis di `out/`, tanpa server dan tanpa basis data.

## Vercel (dipakai sekarang)

- Proyek `umrah-hajj-simulator`. Kiriman ke branch lain membuat pratinjau, kiriman ke `main` menayangkan ke simulator.kloterin.id.
- `bun run build` menjalankan `bun test`, `next build`, lalu menulis `out/sw.js`. Tes yang gagal menghentikan penayangan; versi yang sudah tayang tetap dipakai.
- `vercel.json` mengatur penyimpanan peramban: `sw.js` selalu diperiksa ulang; model 3D dengan `?v=` disimpan setahun karena alamatnya berganti bila isinya berubah.

## Alamat lama

`manasik.kloterin.id` tetap terpasang di proyek yang sama dan memindahkan pengunjung ke `simulator.kloterin.id` beserta progresnya (`src/game/state/pindah.ts`). **Jangan mengubahnya menjadi pengalihan domain di Vercel dan jangan mencabutnya**: progres tersimpan di peramban per alamat, jadi halaman lama harus sempat terbuka untuk membawanya.

## Urutan menayangkan

1. `bun test` dan `bun run build` lulus.
2. Kirim branch dan buka pratinjaunya.
3. **Tunggu persetujuan pemilik proyek.**
4. Majukan `main` ke commit yang disetujui, lalu periksa `/`, `/sw.js`, dan `/manifest.webmanifest`.

Membatalkan: tayangkan ulang versi sebelumnya dari daftar Deployments di Vercel. Pengguna yang sudah menyimpan situs mendapat versi itu pada kunjungan berikutnya.

## Bila service worker bermasalah

Tayangkan `sw.js` berisi `self.addEventListener('activate', (e) => e.waitUntil(caches.delete('manasik-v1').then(() => self.registration.unregister())))`. Jangan hanya menghapus berkasnya.

## Cloudflare Pages (cadangan, belum dicoba)

Perintah `bun run build`, folder hasil `out`. Aturan `vercel.json` perlu ditulis ulang di berkas `_headers`.

# Simpanan versi 1 yang asli

Berkas di folder ini adalah isi `localStorage` (kunci `umrah-hajj-sim-v4`) yang ditulis oleh permainan itu sendiri
pada build sebelum V11 (commit `d17c4e8`, skema simpanan versi 1). Tiap berkas dibuat dengan memainkan build lama di
Chrome headless (`?autopilot=…`) lalu menyalin simpanannya apa adanya; tidak ada yang diketik tangan.
Profil peramban yang dipakai profil sementara, jadi isinya karakter bawaan, bukan data pemain sungguhan.

Berkas berawalan `lama-` menangkap keadaan bab Madinah pada urutan lama (Quba dulu, baru Nabawi) untuk menguji migrasi
ke skema versi 3: tengah bab Quba, Quba selesai tetapi Nabawi belum, tengah bab Nabawi, dan misi `madinah` lepas.
`lama-quba-selesai-nabawi-belum.json` dibuat lewat alat uji `?perjalanan=2` pada build lama; sisanya lewat autopilot.

Uji `logic/save.test.ts` dan `state/store.migrate.test.ts` membaca SEMUA berkas `.json` di sini.

## Menambahkan simpanan Anda sendiri

1. Buka permainan di peramban tempat Anda biasa bermain, tekan F12, buka tab Console.
2. Jalankan: `copy(localStorage.getItem('umrah-hajj-sim-v4'))`
3. Tempel hasilnya ke berkas baru di folder ini, mis. `simpanan-saya.json`, lalu jalankan `bun test`.

Simpanan pribadi memuat nama karakter. Jangan commit berkas itu bila tidak ingin namanya masuk ke repositori.

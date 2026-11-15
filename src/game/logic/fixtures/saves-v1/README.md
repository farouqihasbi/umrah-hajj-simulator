# Simpanan versi 1 yang asli

Berkas di folder ini adalah isi `localStorage` (kunci `umrah-hajj-sim-v4`) yang ditulis oleh permainan itu sendiri
pada build sebelum V11 (commit `d17c4e8`, skema simpanan versi 1). Tiap berkas dibuat dengan memainkan build lama di
Chrome headless (`?autopilot=…`) lalu menyalin simpanannya apa adanya; tidak ada yang diketik tangan.
Profil peramban yang dipakai profil sementara, jadi isinya karakter bawaan, bukan data pemain sungguhan.

Uji `logic/save.test.ts` dan `state/store.migrate.test.ts` membaca SEMUA berkas `.json` di sini.

## Menambahkan simpanan Anda sendiri

1. Buka permainan di peramban tempat Anda biasa bermain, tekan F12, buka tab Console.
2. Jalankan: `copy(localStorage.getItem('umrah-hajj-sim-v4'))`
3. Tempel hasilnya ke berkas baru di folder ini, mis. `simpanan-saya.json`, lalu jalankan `bun test`.

Simpanan pribadi memuat nama karakter. Jangan commit berkas itu bila tidak ingin namanya masuk ke repositori.

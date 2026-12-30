# Umrah & Hajj Simulator 3D

Simulator manasik umrah dan haji di browser, untuk HP dan komputer, dalam bahasa Indonesia. Tayang di [simulator.kloterin.id](https://simulator.kloterin.id).

**Ini alat belajar, bukan pengganti ibadah atau bimbingan pembimbing manasik.** Semua doa dan penjelasan hukum masih berstatus "belum ditinjau pembimbing manasik"; daftarnya di [`docs/TINJAUAN.md`](docs/TINJAUAN.md).

## Isi

- **Halaman pembuka** sebagai halaman utama: film pembuka (Remotion), satu putaran mengelilingi Ka'bah saat digulir, suasana tujuh waktu, lima langkah umrah beserta doanya, dan tanya jawab. Pemain lama melanjutkan lewat tombol "Buka simulator"; permainannya ada di `/app`, yang juga dibuka ikon aplikasi terpasang.
- **Umrah utuh**: miqat Bir Ali, bus, tawaf tujuh putaran, Maqam Ibrahim, Zamzam, sa'i tujuh lintasan, tahallul. Ada Mode Belajar (dipandu), Latihan (tanpa penanda), dan Jelajah.
- **Penjelasan kesalahan**: putaran kurang, lewat dalam Hijir Ismail, sa'i mulai dari Marwah, melewati miqat tanpa ihram, dan lainnya, lengkap dengan kedudukan, cara memperbaiki, dalil, dan perbedaan pendapat.
- **Panduan pria dan wanita**, termasuk haid dan nifas.
- **Madinah dan ziarah**, bandara, hotel, kereta cepat, belanja, serta latihan awal haji (Tahap 4 melengkapinya).
- **Peran**: Jamaah, Explorer, Tour Leader, Mutawwif, Travel Manager (data contoh).
- **Tetap jalan saat sinyal lemah** dan bisa dipasang di layar utama HP.
- **Lapor masalah** tanpa data pribadi.

Tokoh tidak memiliki wajah. Pria berihram tanpa penutup kepala, wanita selalu berhijab.

## Kontrol

| | Komputer | HP |
|---|---|---|
| Jalan | WASD / panah | sentuh sisi kiri layar (joystick) |
| Lari | Shift | tombol lari, atau tarik joystick jauh |
| Putar kamera | seret mouse | geser sisi kanan layar |
| Zoom | roda mouse | cubit dua jari |
| Ganti kamera | C / tombol kamera | tombol kamera |
| Interaksi (shalat, minum) | E / Enter | tombol yang muncul di layar |
| Buku doa | B / tombol buku | tombol buku |
| Suara pembimbing | tombol pengeras suara | tombol pengeras suara |
| Jeda | Esc / tombol jeda | tombol jeda |

## Menjalankan

Butuh [Bun](https://bun.sh).

```bash
bun install
bun run dev        # http://localhost:3000
bun test           # uji aturan, alur umrah, dan data
bun run build      # hasil statis di out/, termasuk sw.js
bun run tinjauan   # susun ulang docs/TINJAUAN.md setelah materi berubah
python3 -m http.server 4173 --directory out
```

Simpanan luring hanya aktif pada hasil `build`, tidak pada `dev`. Peramban mengizinkannya di `https` dan `localhost` saja, jadi tidak aktif lewat alamat IP Wi-Fi.

## Struktur

```
app/                 halaman Next.js dan gaya tampilan
src/game/logic/      aturan murni beserta ujinya (tawaf, sa'i, Hijir, kelancaran, laporan)
src/game/data/       doa, kesalahan, panduan, misi, denah
src/game/state/      state permainan, simpanan, dan aturan ibadah per frame (ritual.ts)
src/game/render/     dunia 3D
src/game/ui/         menu, panel, tombol
public/assets/       model 3D dan logo
tools/blender/       pembuat model 3D; tools/rhino/ ornamen
tools/pwa/           service worker dan penyusun daftar berkasnya
tools/tinjauan/      penyusun daftar tinjauan
```

## Cara kerja bagian Tahap 3

- **Luring** (`tools/pwa/sw.js`, `ui/Offline.tsx`): berkas inti (4,8 MB) disimpan saat kunjungan pertama, model 3D (5,5 MB) menyusul satu per satu 12 detik sesudahnya, kecuali mode hemat data menyala. Halaman diambil dari jaringan paling lama 3 detik, lalu dari simpanan. Alamat model memuat sidik isinya, jadi versi lama dan baru tidak tertukar.
- **Lapor masalah** (`logic/report.ts`, `ui/Report.tsx`): situs tidak mengirim apa pun. Pengguna melihat seluruh isi laporan, lalu menyalin atau membagikannya sendiri. Nomor HP, paspor, KTP, surel, dan tautan disamarkan. Tombol WhatsApp membuka pesan yang sudah terisi ke nomor `LAPOR_WA` di `config/lapor.ts`; nomor itu terlihat publik, dan pesan baru terkirim setelah pengguna menekan kirim.
- **Kualitas otomatis** (`logic/perf.ts`): bila FPS di bawah 30 selama dua pengukuran lima detik berturut-turut, kualitas turun satu tingkat. Tidak pernah naik sendiri, dan berhenti bila pemain memilih kualitasnya. Lihat angkanya dengan `?stats=1`.
- **Uji alur** (`state/umrahJalan.test.ts`): jamaah berjalan langkah demi langkah dari miqat sampai tahallul lewat aturan yang dipakai permainan.

Uji main otomatis di browser: `?autopilot=utuh`, `utuhlatihan`, `latihan`, `1`, `sai`, `haji`, `madinah`, dan lainnya.

## Batasan

- FPS di HP sungguhan dan suara pembimbing **belum diuji**.
- Bangunan adalah pendekatan dari denah terbuka dan rujukan visual, bukan replika resmi. Ukurannya di [`docs/UKURAN.md`](docs/UKURAN.md).
- Bidang kaligrafi kiswah kosong sampai berkas yang sudah diperiksa tersedia.
- Haji belum lengkap: hadyu, tawaf ifadhah, dan tawaf wada' masih berupa teks.
- Di iPhone, simpanan bisa dihapus Safari bila situs lama tidak dibuka. Memasangnya ke layar utama mengurangi risiko itu.

## Dokumen

[Audit](docs/AUDIT.md) · [Rencana](docs/ROADMAP.md) · [Pelajaran dari panduan lain](docs/REFERENSI-HARAMAIN.md) · [Tinjauan pembimbing](docs/TINJAUAN.md) · [Penayangan](docs/DEPLOY.md) · [Lisensi aset](docs/LISENSI-ASET.md) · [Pilihan lisensi](docs/PILIHAN-LISENSI.md) · [Catatan pengembangan](docs/CATATAN-PENGEMBANGAN.md)

## Lisensi

Lisensi proyek **belum dipilih**; sampai ada berkas `LICENSE`, semua hak pada pemilik proyek. Denah memakai data © kontributor OpenStreetMap (ODbL). Huruf Amiri, Fraunces, dan Plus Jakarta Sans berlisensi OFL.

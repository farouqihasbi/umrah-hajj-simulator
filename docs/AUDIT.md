# Audit Tahap 0

Tanggal 2026-12-23, branch `claude/tahap-0-audit` (berisi semua pekerjaan aset sampai commit 1eca49c). Acuan: `docs/SPESIFIKASI.md`.

- **selesai**: ada, bisa dimainkan, dan memenuhi isi spesifikasi.
- **sebagian**: ada, tetapi ada bagian spesifikasi yang belum terpenuhi.
- **belum**: tidak ditemukan di kode.

Peta kode dibuat dengan graphify dari `src/` dan `tools/`: 305 berkas, 2.988 simpul, 10.206 hubungan. Pusatnya `useGame` (`src/game/state/store.ts`, 155 hubungan). Karena itu perubahan di store berdampak paling luas. Keadaan saat audit: 647 test lulus.

Baris umrah dan cara bermain diperbarui pada akhir Tahap 2 (2026-12-23, branch `claude/tahap-2-umrah-utuh`): temuan 1 dan 3 sudah dikerjakan.

## Temuan utama

1. **Putaran lewat dalam Hijir Ismail masih dihitung.** `stepTawaf` diberi jalur tujuh putaran yang memotong Hijir Ismail dan mengembalikan 7 putaran. Pemain sekarang hanya terhalang kotak tabrakan di `src/game/render/Kaaba.tsx`. Aturan, penjelasan dan test-nya belum ada.
2. **Haji berhenti di hari Tasyriq.** Hadyu, tahallul, tawaf ifadhah, sa'i haji, nafar dan tawaf wada' hanya berupa teks. Waktu wukuf dan jumlah kerikil tidak punya aturan.
3. **Kesalahan belum dijelaskan sebagai rukun, wajib, atau sunnah.** Yang ada hanya peringatan arah.
4. **Belum ada suara lingkungan.** PWA dan kualitas otomatis dikerjakan di Tahap 3.
5. **FPS di HP belum diuji.**

## Lokasi

| Lokasi | Status | Bukti | Kekurangan |
|---|---|---|---|
| Bandara Jeddah | sebagian | `src/game/data/arrival.ts`, `src/game/render/transit/Airport.tsx` | Tata ruang bukan denah asli; antrean tidak bergerak; keberangkatan pulang belum ada |
| Bandara Madinah | sebagian | `src/game/data/arrival.ts`, `src/game/config/airport.ts` | Sama dengan Jeddah; memakai bangunan yang sama |
| Imigrasi dan bagasi | selesai | `src/game/data/arrival.ts`, `src/game/ui/ArrivalUi.tsx`, `src/game/logic/arrival.test.ts` | |
| Bus rombongan | selesai | `src/game/render/transit/BusRide.tsx`, `src/game/logic/boarding.ts`, `src/game/logic/boarding.test.ts` | |
| Masjid Nabawi | sebagian | `src/game/render/madinah/Nabawi.tsx`, `src/game/render/madinah/nabawiModules.ts` | Payung hanya terbuka atau tertutup menurut waktu, tanpa gerak; bagian dalam sederhana |
| Raudhah | selesai | `src/game/data/madinahMission.ts`, `src/game/render/madinah/Nabawi.tsx` | Izin dan antre berupa simulasi |
| Baqi' | sebagian | `src/game/data/madinahMission.ts`, `src/game/config/madinah.ts` | Bagian dalam belum dibuat |
| Quba | selesai | `src/game/render/madinah/Quba.tsx`, `src/game/data/hari1.ts` | Bentuk masih penyederhanaan |
| Qiblatain | sebagian | `src/game/render/madinah/Sites.tsx`, `src/game/data/ziarahMd.ts` | Bangunan umum, belum menyerupai aslinya; interior belum ada |
| Uhud | sebagian | `src/game/render/madinah/Sites.tsx`, `src/game/data/madinahMission.ts` | Gunung berupa bentuk sederhana, belum dari kontur |
| Hotel Madinah | sebagian | `src/game/render/madinah/City.tsx`, `src/game/render/madinah/Sites.tsx` | Lobi, koridor dan kamar ada; ruang makan belum |
| Pertokoan Madinah | selesai | `src/game/render/madinah/City.tsx`, `src/game/data/shop.ts`, `src/game/ui/ShopUi.tsx` | |
| Miqat Bir Ali | sebagian | `src/game/render/madinah/BirAli.tsx`, `src/game/data/miqat.ts`, `src/game/ui/Miqat.tsx` | Bisa dimainkan penuh; tata letak rancangan, bukan denah |
| Ka'bah, Hajar Aswad, Rukun Yamani | selesai | `src/game/render/Kaaba.tsx`, `src/game/config/world.ts`, `tools/blender/build_tahap1.py` | Bidang kaligrafi menunggu berkas dari pemilik proyek |
| Hijir Ismail | sebagian | `src/game/config/world.ts`, `src/game/render/Kaaba.tsx` | Pemain tidak bisa masuk; aturan putaran belum ada (temuan 1) |
| Maqam Ibrahim | selesai | `src/game/render/Kaaba.tsx`, `src/game/render/Haram.tsx` | |
| Mataf dan bangunan masjid | selesai | `src/game/render/haram/Building.tsx`, `src/game/render/haram/modules.ts`, `tools/blender/build_tahap2.py` | Ornamen dan sebagian ukuran masih estimasi |
| Mas'a Shafa-Marwah | selesai | `src/game/render/Masaa.tsx`, `src/game/render/haram/masaaModules.ts` | Satu lantai |
| Zamzam | selesai | `src/game/data/haramFacilities.ts`, `src/game/render/haram/Facilities.tsx` | |
| Lantai atas | sebagian | `src/game/render/haram/Floor2.tsx`, `src/game/render/haram/Lift.tsx`, `src/game/data/haramUpper.ts` | Lantai 2 ada; atap dan tawaf atau sa'i di lantai atas belum |
| Hotel Makkah | selesai | `src/game/render/makkah/ZamzamHotel.tsx`, `src/game/render/makkah/Mall.tsx`, `src/game/data/hotels.ts` | |
| Jalan sekitar Masjidil Haram | belum | `docs/ROADMAP.md` (tahap 5 rekonstruksi masih tercatat "Belum") | Di sekeliling masjid baru ada pelataran dan Abraj Al-Bait |
| Mina | sebagian | `src/game/render/masyair/Masyair.tsx`, `src/game/data/masyairOsm.ts` | Bukit di sekelilingnya belum ada; jamaah diam |
| Arafah dan Jabal Rahmah | sebagian | `src/game/render/masyair/Masyair.tsx`, `tools/blender/build_tahap5.py` | Kontur estimasi; jamaah diam |
| Muzdalifah | sebagian | `src/game/render/masyair/Masyair.tsx` | Jamaah diam; pengumpulan kerikil satu tombol |
| Jamarat | sebagian | `src/game/render/masyair/Masyair.tsx`, `src/game/render/masyair/modules.ts` | Hanya lantai dasar yang bisa dilalui; ramp belum; jamaah diam |

## Syarat setiap lokasi

| Syarat | Status | Bukti | Kekurangan |
|---|---|---|---|
| Skala meter | selesai | `docs/UKURAN.md`, `src/game/config/world.ts` | |
| Sumber ukuran | sebagian | `docs/UKURAN.md` | Sudah ditandai terverifikasi atau estimasi; bandara, hotel dan ziarah belum lengkap; folder `referensi/` belum ada |
| Satu angka jarak sa'i | selesai | `docs/UKURAN.md`, `README.md` | Dipakai 373 m (OpenStreetMap). Angka 240 m berasal dari versi pertama dan sudah dihapus dari README, menu, dan materi sa'i |
| Siang, senja, malam, subuh | selesai | `src/game/config/timeOfDay.ts`, `src/game/config/timeOfDay.test.ts` | Tujuh pilihan suasana, tanpa jam |
| Kerumunan sepi, sedang, padat | sebagian | `src/game/data/haramCrowd.ts`, `src/game/data/saiCrowd.ts`, `src/game/config/timeOfDay.ts` | Mengalir di Mataf dan Mas'a; jumlahnya ikut waktu dan kualitas grafis, belum bisa dipilih pemain; kawasan haji belum mengalir |
| Penanda Arab, Inggris, Indonesia | sebagian | `src/game/data/haramBoard.ts`, `src/game/render/masyair/Masyair.tsx` | Umumnya Indonesia, sebagian dengan Arab; Inggris belum merata |
| Suara lingkungan | belum | `src/game/ui/voice.ts`, `src/game/ui/MadinahUi.tsx` | Yang ada hanya suara pembimbing dan satu nada pemberitahuan |

## Umrah

| Ritual | Status | Bukti | Kekurangan |
|---|---|---|---|
| Ihram dan niat di miqat | selesai | `src/game/ui/Miqat.tsx`, `src/game/logic/ihram.ts`, `src/game/logic/ihram.test.ts` | Belum ditinjau pembimbing |
| Talbiyah | sebagian | `src/game/data/duas.ts`, `src/game/ui/Miqat.tsx` | Teks ada; audio belum |
| Tawaf 7 putaran | selesai | `src/game/logic/tawaf.ts`, `src/game/logic/tawaf.test.ts` | |
| Putaran lewat dalam Hijir Ismail tidak dihitung | selesai | `src/game/logic/hijr.ts`, `src/game/logic/tawaf.ts`, `src/game/logic/hijr.test.ts` |  |
| Shalat 2 rakaat | sebagian | `src/game/render/Player.tsx`, `src/game/data/duas.ts` | Satu tombol dan penjelasan; pemain tidak memeragakan |
| Zamzam | selesai | `src/game/data/haramFacilities.ts`, `src/game/data/duas.ts` | |
| Sa'i 7 lintasan | selesai | `src/game/logic/sai.ts`, `src/game/logic/sai.test.ts`, `src/game/data/kesalahan.ts` | Mulai dari Marwah kini dijelaskan |
| Tahallul | selesai | `src/game/logic/tahallul.ts`, `src/game/ui/Tahallul.tsx`, `src/game/logic/tahallul.test.ts` | |
| Alur miqat sampai tahallul tanpa terputus | selesai | `src/game/state/store.ts` (`startUmrah`, `flowNext`) | Jalan kaki hotel ke gerbang dilewati di alur ini |

## Haji

| Ritual | Status | Bukti | Kekurangan |
|---|---|---|---|
| Pilihan tamattu', ifrad, qiran | belum | `src/game/data/haji.ts` | Hanya disebut berbeda di komentar kode |
| 8 Dzulhijjah: ihram haji | belum | `src/game/data/haji.ts` | Misi mulai dengan anggapan sudah berihram |
| 8 Dzulhijjah: tarwiyah di Mina | sebagian | `src/game/data/haji.ts` | Pilihan langsung ke Arafah hanya berupa teks |
| 9: wukuf | sebagian | `src/game/data/haji.ts`, `src/game/data/haji.test.ts` | Menunggu 6 detik; aturan sejak tergelincir matahari belum ada |
| 9: ke Muzdalifah setelah terbenam | sebagian | `src/game/data/haji.ts` | Urutan ada; syarat waktu belum |
| 10: Jumrah Aqabah 7 kerikil | sebagian | `src/game/data/haji.ts` | Satu tombol; kerikil tidak dihitung satu per satu |
| 10: hadyu, tahallul awal dan tsani | belum | `src/game/data/haji.ts` | Hanya disebut di kartu |
| 10: tawaf ifadhah dan sa'i | belum | `src/game/data/haji.ts` | Pemain diarahkan ke misi umrah |
| 11-13: mabit dan tiga jumrah | sebagian | `src/game/data/haji.ts`, `src/game/data/haji.test.ts` | Hanya satu hari dimainkan; urutan jumrah sudah benar |
| Nafar awal atau tsani | belum | `src/game/data/haji.ts` | Hanya disebut di kartu |
| Tawaf wada' | belum | `src/game/data/haji.ts` | Hanya disebut di kartu |

## Cara bermain

| Butir | Status | Bukti | Kekurangan |
|---|---|---|---|
| Mode Belajar | selesai | `src/game/logic/learn.ts`, `src/game/ui/Learn.tsx` | Belum diuji jamaah |
| Mode Latihan tanpa petunjuk | selesai | `src/game/logic/learn.ts`, `src/game/ui/Hud.tsx`, `src/game/logic/learn.test.ts` | Perjalanan bus tetap dipandu |
| Mode Jelajah | selesai | `src/game/ui/Menus.tsx`, `src/game/data/jelajah.ts`, `src/game/logic/roles.ts` | Tawaf dan sa'i sukarela sudah bisa |
| Penjelasan kesalahan | selesai | `src/game/data/kesalahan.ts`, `src/game/ui/Learn.tsx` | Untuk umrah; belum ditinjau pembimbing |
| Panduan pria dan wanita | selesai | `src/game/data/panduan.ts`, `src/game/ui/Learn.tsx` | Belum ditinjau pembimbing |
| Kondisi haid | selesai | `src/game/data/panduan.ts`, `src/game/ui/Learn.tsx` | Berupa panduan dan pilihan, bukan adegan 3D; belum ditinjau pembimbing |
| Skenario terpisah rombongan | selesai | `src/game/logic/incident.ts`, `src/game/logic/incident.test.ts` | Pemain menolong jamaah lain; pemain sendiri yang tersesat belum |
| Skenario lupa hitungan | belum | `src/game/logic/ask.ts` | Pertanyaan diarahkan ke pembimbing |
| Skenario kelelahan | belum | `src/game/data/haramFacilities.ts` | Hanya ada bangku istirahat |
| Skenario mataf padat | belum | `src/game/data/kb.ts` | Hanya satu penjelasan |
| Skenario kursi roda | sebagian | `src/game/render/people/Wheelchair.tsx`, `src/game/data/haramNav.ts` | Ada jamaah berkursi roda dan rute akses; pemain belum bisa memakainya |
| Teks dan tombol besar | selesai | `src/game/ui/Menus.tsx` | Tiga ukuran; belum diuji pada lansia |
| Narasi suara | sebagian | `src/game/ui/voice.ts`, `src/game/logic/subtitle.ts` | Memakai suara bawaan perangkat; belum diuji dengar |
| Kontrol satu jari | sebagian | `src/game/ui/Controls.tsx`, `src/game/logic/auto.ts` | Jalan otomatis hanya saat tawaf dan sa'i |
| Simpan otomatis | selesai | `src/game/state/store.ts`, `src/game/logic/save.test.ts` | |
| "Ulangi penjelasan" | selesai | `src/game/ui/Hud.tsx`, `src/game/ui/MadinahUi.tsx` |  |
| "Kembali ke titik terakhir" | selesai | `src/game/state/store.ts`, `src/game/ui/Menus.tsx` |  |
| Nilai hanya pemahaman tata cara | selesai | `src/game/logic/practice.ts`, `src/game/ui/Journal.tsx` | Kuis tanpa skor |

## Ketepatan, performa, dan uji coba

| Butir | Status | Bukti | Kekurangan |
|---|---|---|---|
| Doa: Arab, latin, arti, sumber | selesai | `src/game/data/duas.ts` | |
| Status tinjauan per materi | sebagian | `src/game/data/review.ts`, `src/game/data/duas.ts`, `src/game/data/kesalahan.ts` | Langkah haji belum |
| Perbedaan pendapat dengan sumber | sebagian | `src/game/data/kesalahan.ts`, `src/game/data/panduan.ts` | Umrah sudah; haji belum |
| Pernyataan alat belajar | selesai | `src/game/ui/Menus.tsx`, `src/game/ui/Certificate.tsx` | |
| Muatan awal di bawah 15 MB | selesai | `src/game/render/Kaaba.tsx`, `src/game/render/haram/InstLod.tsx` | Sekitar 3,0 MB model ditambah 1,4 MB seluruh kode dalam gzip, dihitung dari ukuran berkas |
| 30 FPS di HP kelas menengah | belum | `src/game/render/GameCanvas.tsx` | Belum diuji di HP; alat ukur FPS `?stats=1` sudah ada |
| Kualitas turun otomatis | selesai | `src/game/logic/perf.ts`, `src/game/render/AutoQuality.tsx`, `src/game/logic/perf.test.ts` | Belum dicoba di HP sungguhan |
| Test alur umrah | selesai | `src/game/state/e2e.test.ts`, `src/game/logic/hijr.test.ts`, `src/game/logic/learn.test.ts` |  |
| PWA | selesai | `tools/pwa/sw.js`, `src/game/ui/Offline.tsx`, `public/manifest.webmanifest` | Diuji di Chromium; pemasangan di Android dan iPhone belum diuji |
| `docs/TINJAUAN.md` | selesai | `docs/TINJAUAN.md`, `tools/tinjauan/build.ts`, `tools/tinjauan/tinjauan.test.ts` | Menunggu diisi pembimbing |
| Tombol "Lapor masalah" | selesai | `src/game/ui/Report.tsx`, `src/game/logic/report.ts`, `src/game/logic/report.test.ts` | Tujuan WhatsApp diisi pemilik proyek 2026-12-24 |
| LICENSE | belum | `docs/PILIHAN-LISENSI.md` | Tiga pilihan sudah diusulkan; menunggu keputusan pemilik proyek |

## Alat 3D di komputer pemilik proyek

Diperiksa lewat PowerShell pada 2026-12-23, hanya membaca:

- Rhino 9.2 (9.2.26342), dengan folder plug-in Grasshopper 1 dan Grasshopper 2.
- `RhinoCode.exe` menyediakan perintah `list`, `command`, dan `script` untuk menjalankan skrip di Rhino yang sedang terbuka. Menjalankan skrip dengannya belum diuji.
- Blender 5.3.

Skrip `tools/rhino/ornamen.py` yang ada memakai pustaka rhino3dm, bukan RhinoCommon. Tahap 1 perlu menggantinya sesuai `docs/ASET.md`.

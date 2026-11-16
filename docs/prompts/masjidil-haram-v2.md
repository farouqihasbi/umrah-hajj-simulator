<!-- Prompt V2 (Masjidil Haram Expansion). Disimpan apa adanya dari tempelan pemilik proyek pada 2026-11-16. -->

# MASTER PROMPT — MASJIDIL HARAM EXPANSION V2
## UMRAH & HAJJ SIMULATOR 3D
### FULLY EXPLORABLE BRICK-BUILT GRAND MOSQUE

## 1. PERAN DEVELOPER

Bertindak sebagai Senior Game Developer, Blender Architectural Modeler, BIM Specialist, React Three Fiber Engineer, Level Designer, dan Technical Artist.

Kembangkan Masjidil Haram yang sudah ada menjadi kompleks bangunan 3D bertingkat yang detail, saling terhubung, dan benar-benar dapat dijelajahi oleh pemain.

Jangan membuat proyek baru.

Pertahankan:
- Ka'bah dan Mataf.
- Sistem tawaf tujuh putaran.
- Sistem sa'i tujuh lintasan.
- Player Controller.
- NPC Tour Leader.
- Mutawwif.
- Karakter jamaah.
- Player Role System.
- Mini-map.
- Sistem misi.
- Sistem hotel dan transportasi.

Semua bangunan harus mengikuti gaya construction-brick 3D, seperti model arsitektur dari balok mainan.

Semua karakter berbentuk minifigure tanpa wajah.

## 2. ARCHITECTURAL ACCURACY

Masjidil Haram tidak boleh terlihat seperti bangunan masjid generik.

Gunakan referensi:
- Foto udara.
- Citra satelit.
- Foto interior.
- Denah yang tersedia secara resmi.
- Referensi arsitektur.
- Data geometri yang dapat diverifikasi.

Rekonstruksi:
- Bentuk keseluruhan kompleks.
- Orientasi Ka'bah.
- Area Mataf.
- Struktur massa bangunan.
- Area Mas'a.
- Menara.
- Gerbang.
- Hubungan dengan jaringan jalan Makkah.
- Posisi Abraj Al Bait.

Jika data tidak tersedia, gunakan rekonstruksi interpretatif yang diberi penanda sebagai model simulasi, bukan replika resmi 1:1.

## 3. KA'BAH DETAIL MODEL V2

Buat Ka'bah sebagai aset utama dengan:

- Struktur bangunan brick-built hitam.
- Kiswah dengan detail ornamentasi emas yang tervalidasi.
- Pintu Ka'bah.
- Hajar Aswad.
- Rukun Yamani.
- Hijr Ismail.
- Mizab.
- Syadzarwan.
- Area lantai di sekeliling Ka'bah.

Gunakan bentuk model yang dapat dikenali dari dekat dan jauh.

Buat material:
- Black fabric-inspired brick material.
- Gold metal.
- White marble tile.
- Stone.
- Plastic brick finish.

Hindari tulisan Arab palsu atau ornamen acak.

## 4. MATAF LEVEL SYSTEM

Buat area Mataf dengan beberapa tingkat sirkulasi yang relevan.

Fitur:
- Pelataran utama.
- Jalur pejalan kaki.
- Lantai atas yang memiliki area sirkulasi dan pandangan ke Ka'bah.
- Koridor penghubung.
- Ramp.
- Tangga.
- Eskalator.
- Lift pada area yang sesuai.

Tidak semua jalur harus dibuka dalam satu versi game. Buat sistem akses bertahap berdasarkan zona.

Gunakan navmesh dan collision terpisah untuk setiap elevasi.

## 5. TAWAF SIMULATION V2

Tingkatkan sistem tawaf.

Fitur:
- Deteksi tujuh putaran berdasarkan checkpoint.
- Validasi arah pergerakan.
- Validasi garis awal.
- Progress HUD 0/7 sampai 7/7.
- Tour Guide instructions.
- Penanda lokasi Hajar Aswad.
- NPC bergerak melawan arah jarum jam.
- Crowd density adjustment.
- Sistem menghindari tabrakan.
- Animasi berjalan yang natural.
- Kamera dapat mengikuti pemain tanpa menembus jamaah atau bangunan.
- Sistem pause dan resume.

Gunakan state machine untuk menyimpan status ritual.

Jangan menghitung putaran hanya dengan mendeteksi ketika pemain melintasi satu garis.

## 6. BANGUNAN UTAMA MASJIDIL HARAM

Bangun struktur modular:

### Architectural Components

- Structural columns.
- Decorative columns.
- Arches.
- Arcades.
- Balustrades.
- Floor slabs.
- Ceiling panels.
- Entrances.
- Railings.
- Skylight elements bila sesuai.
- Interior walls.
- Decorative lighting.

Buat bentuk balok mainan dengan sambungan dan beveled edges.

Pertahankan proporsi dan ritme arsitektur aslinya.

Gunakan Blender Geometry Nodes atau instancing untuk pengulangan pilar dan lengkungan.

## 7. GERBANG MASJID

Bangun model gerbang yang dapat diakses pemain.

Prioritaskan gerbang yang sudah diverifikasi, termasuk:
- King Abdulaziz Gate.
- King Fahd Gate.
- King Abdullah Gate.
- As-Salam Gate.

Setiap gerbang harus mempunyai:
- Model arsitektur khusus.
- Pintu masuk.
- Jalur pedestrian.
- Signage.
- Marker mini-map.
- NPC pengunjung.
- Penunjuk tujuan.
- Waypoint menuju Mataf atau fasilitas terdekat.

Jangan menempatkan gerbang secara acak.

## 8. INTERIOR MASJID

Buat interior lengkap yang dapat dijelajahi:

- Lantai shalat.
- Pilar.
- Lengkungan.
- Plafon.
- Lampu.
- Rak Al-Qur'an.
- Tempat Zamzam.
- Jalur kursi roda.
- Jalur pejalan kaki.
- Tangga.
- Lift.
- Eskalator.
- Area istirahat yang sesuai.

Tambahkan titik interaksi edukatif.

Contoh:
"Papan informasi: Arah menuju Mataf"

Pemain dapat membuka informasi atau mengikuti navigasi.

## 9. SAFA–MARWA V2

Buat kawasan Mas'a yang dapat diakses dari Masjidil Haram.

Fitur:
- Titik Safa.
- Titik Marwah.
- Koridor sa'i.
- Penanda hijau.
- Lantai.
- Kolom.
- Signage.
- Jalur aksesibilitas.
- NPC jamaah.
- Sistem tujuh lintasan.

Misi harus mencatat arah perjalanan:
Safa ke Marwah sebagai lintasan pertama, dan lintasan ketujuh berakhir di Marwah.

## 10. SMART NPC CROWD SYSTEM

Buat keramaian jamaah dengan NPC brick-style tanpa wajah.

Kategori:
- Pria ihram.
- Wanita berhijab.
- Jamaah lanjut usia.
- Jamaah pengguna kursi roda.
- Tour Leader.
- Mutawwif.
- Petugas kebersihan.
- Petugas keamanan.

NPC memiliki:
- Waypoint.
- Navigation states.
- Collision avoidance.
- Animation LOD.
- Walking speed variation.
- Group formations.

Jangan menempatkan semua jamaah dengan pose statis yang sama.

Jangan memblokir pemain tanpa mekanisme pemulihan.

## 11. INTERACTIVE FACILITIES

Tambahkan:

### Zamzam Station
Pemain dapat mendekati titik air Zamzam dan menjalankan animasi minum secara edukatif.

### Quran Shelves
Pemain dapat membuka informasi atau materi belajar.

### Escalator
Pemain dapat menggunakan eskalator untuk berpindah antarlantai.

### Elevator
Pemain dapat memilih lantai yang tersedia.

### Navigation Board
Pemain dapat melihat arah menuju gerbang, Mataf, Mas'a atau fasilitas.

### Shoe Storage
Pemain dapat berinteraksi dengan tempat penyimpanan sandal secara simulatif.

## 12. PRAYER TIME ATMOSPHERE

Tambahkan siklus waktu:

- Subuh.
- Pagi.
- Zuhur.
- Asar.
- Magrib.
- Isya.
- Larut malam.

Gunakan data jadwal salat yang tervalidasi.

Perubahan lingkungan:
- Cahaya matahari.
- Pencahayaan dalam masjid.
- Lampu halaman.
- Kepadatan NPC.
- Aktivitas jamaah.
- Suara lingkungan yang sesuai.

Jangan menjadikan ibadah sebagai aktivitas kompetitif.

## 13. WORLD CONNECTION

Hubungkan Masjidil Haram dengan dunia Makkah.

Area yang terhubung:
- Abraj Al Bait.
- Tower Zamzam.
- Hotel.
- Mall.
- Jalan pedestrian.
- Jalan raya.
- Titik drop-off bus.
- Toko dan restoran.

Pemain harus dapat berjalan dari hotel menuju masjid menggunakan jalur yang dapat dimainkan, tanpa teleportasi pada area yang memang sudah dimodelkan.

Gunakan world streaming untuk kawasan yang luas.

## 14. BLENDER ASSET PIPELINE

Buat aset modular:

- Kaaba.glb
- HijrIsmail.glb
- MaqamIbrahim.glb
- Mataf.glb
- HaramColumns.glb
- HaramArches.glb
- HaramFloors.glb
- HaramGates.glb
- HaramMinarets.glb
- Masaa.glb
- HaramEscalators.glb
- HaramElevators.glb
- HaramFacilities.glb

Semua aset menggunakan:
- Skala meter.
- Origin yang konsisten.
- UV mapping.
- PBR materials.
- LOD.
- Collision meshes.
- Optimasi untuk mobile.

Gunakan objek balok modular tanpa menciptakan jutaan mesh individual.

## 15. REACT THREE FIBER INTEGRATION

Buat komponen:
- HaramWorld
- KaabaScene
- MatafZone
- TawafController
- HaramInterior
- HaramFloorManager
- HaramGateManager
- MasaaScene
- SaiController
- HaramNPCManager
- HaramLighting
- HaramNavigation
- HaramInteractionSystem

Gunakan TypeScript, React Three Fiber, Drei, Rapier, dan Zustand.

Pisahkan visualisasi dari logika ritual dan sistem navigasi.

## 16. PERFORMANCE

Target:
- Desktop: 60 FPS pada hardware target yang mendukung.
- Smartphone menengah: 30 FPS stabil dengan preset sesuai kemampuan.
- Area luar dan dalam masjid dimuat sesuai kebutuhan.
- NPC jauh menggunakan versi low-detail.
- Bangunan statis menggunakan baked lighting ketika memungkinkan.

Uji performa pada perangkat nyata.

Jangan mengklaim target performa telah tercapai sebelum pengujian.

## 17. GAMEPLAY MISSION

Tambahkan misi:

"Menjelajahi Masjidil Haram"

Alur:
1. Pemain berada di depan hotel.
2. Mengikuti waypoint menuju Masjidil Haram.
3. Memasuki salah satu gerbang.
4. Menelusuri koridor.
5. Menuju area Mataf.
6. Mendengarkan arahan mutawwif.
7. Memulai tawaf.
8. Menyelesaikan tujuh putaran.
9. Menuju area Safa.
10. Menyelesaikan tujuh lintasan sa'i.
11. Melanjutkan simulasi tahallul.
12. Kembali ke hotel.

Tambahkan checkpoint dan autosave.

## 18. ACCEPTANCE CRITERIA

Pengembangan berhasil apabila:

1. Masjidil Haram tampil lebih detail dan mudah dikenali.
2. Arsitektur bertingkat dan koridor saling terhubung.
3. Pemain dapat masuk melalui gerbang.
4. Pemain dapat menggunakan tangga, eskalator, dan lift yang diimplementasikan.
5. Ka'bah dan Mataf mempunyai detail yang lebih baik.
6. Tawaf tujuh putaran tetap berfungsi.
7. Sa'i tujuh lintasan tetap berfungsi.
8. Jamaah NPC bergerak natural.
9. Pemain dapat berjalan dari hotel menuju masjid.
10. Sistem waypoint bekerja.
11. Semua karakter tetap tanpa wajah.
12. Semua aset menggunakan gaya construction-brick.
13. Game dapat dimainkan pada desktop dan HP.

## 19. IMPLEMENTATION PLAN

Tahap 1:
Audit model Masjidil Haram yang sudah ada.

Tahap 2:
Perbaiki Ka'bah dan Mataf.

Tahap 3:
Bangun bangunan utama bertingkat.

Tahap 4:
Bangun gerbang, koridor, tangga, dan eskalator.

Tahap 5:
Bangun Mas'a dan interior.

Tahap 6:
Tambahkan NPC, fasilitas, dan navigasi.

Tahap 7:
Hubungkan dengan hotel dan dunia Makkah.

Tahap 8:
Lakukan regression testing seluruh gameplay.

## 20. INSTRUKSI FINAL

KEMBANGKAN MASJIDIL HARAM YANG SUDAH ADA.

Jangan membuat proyek baru.

Jangan menghapus fitur sebelumnya.

Jangan mengganti gaya visual menjadi realistis.

Pertahankan seluruh dunia dengan gaya brick-built 3D dan semua karakter tanpa wajah.

Prioritaskan pengalaman pemain berjalan dari kawasan hotel menuju Masjidil Haram, memasuki gerbang, menjelajahi interior, menyelesaikan tawaf dan sa'i, kemudian keluar kembali ke kawasan kota.

Hasil akhir adalah kompleks Masjidil Haram 3D yang luas, bertingkat, detail, interaktif, edukatif, dan benar-benar dapat dimainkan.

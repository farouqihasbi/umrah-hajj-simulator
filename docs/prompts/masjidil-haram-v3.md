<!-- Prompt V3 (Masjidil Haram Interior Expansion). Disimpan apa adanya dari tempelan pemilik proyek pada 2026-11-17. -->

# UMRAH & HAJJ SIMULATOR 3D
## MASJIDIL HARAM — INTERIOR EXPANSION V3
### Multi-Floor Architecture, Indoor Navigation & Interactive Mosque

## 1. TUJUAN PENGEMBANGAN

Bertindak sebagai Senior Game Developer, Blender Architectural Artist, BIM Specialist, React Three Fiber Engineer, dan Game Level Designer.

Kembangkan interior Masjidil Haram yang sudah ada menjadi kompleks 3D bertingkat dengan sistem navigasi, interaksi, fasilitas, dan gameplay yang realistis.

Jangan membangun proyek baru. Perbaiki dan perluas scene yang sudah tersedia.

Pertahankan seluruh fitur game sebelumnya, termasuk:
- Ka'bah dan Mataf.
- Tawaf tujuh putaran.
- Sa'i tujuh lintasan.
- Karakter minifigure tanpa wajah.
- Tour Leader dan mutawwif.
- Sistem misi.
- Hotel.
- Transportasi.
- World Map.
- Player Role System.

## 2. STANDAR VISUAL

Seluruh bangunan menggunakan gaya konstruksi balok mainan 3D.

Gunakan:
- Modular bricks.
- Smooth plastic tiles.
- Rounded brick edges.
- Brick-built columns.
- Curved brick arches.
- Gold-colored decorative blocks.
- Cream and white structural bricks.
- Transparent plastic glass.
- Soft realistic shadows.
- Cinematic lighting.

Seluruh karakter harus tetap tanpa mata, hidung, mulut, dan alis.

Jangan mengubah arsitektur Masjidil Haram menjadi masjid generik.

## 3. SISTEM BANGUNAN BERTINGKAT

Bangun area Masjidil Haram menggunakan sistem lantai yang saling terhubung.

Modelkan elevasi berdasarkan referensi arsitektur aktual, bukan menetapkan ketinggian lantai secara acak.

Area:
- Mataf utama.
- Area shalat lantai dasar.
- Lantai atas.
- Koridor sirkulasi.
- Area balkon.
- Ramp.
- Tangga.
- Eskalator.
- Lift.
- Area aksesibilitas.
- Mas'a Safa–Marwah.

Setiap area memiliki:
- Collision mesh.
- Navigation mesh.
- Location ID.
- Floor ID.
- Waypoint.
- Interactive objects.
- Area boundaries.

## 4. INTERIOR ARSITEKTUR

Buat interior lebih kaya dengan:

### Pilar dan Lengkungan
- Kolom modular.
- Arcade arches.
- Dekorasi kapital kolom.
- Detail sambungan balok.
- Pola pengulangan arsitektur.
- Pencahayaan antar-kolom.

### Lantai
- Ubin marmer putih bergaya balok.
- Material lantai yang sesuai area.
- Pola lantai.
- Sambungan tile.
- Pembatas area.

### Plafon
- Ceiling panels.
- Decorative beams.
- Lamp fixtures.
- Recessed lighting.
- Ornamen sesuai referensi.

### Dinding
- Arch openings.
- Decorative panels.
- Wall signage.
- Directional boards.
- Window elements sesuai lokasi.

Gunakan Blender Geometry Nodes untuk elemen berulang.

## 5. SISTEM ESKALATOR

Buat eskalator interaktif.

Pemain dapat:
1. Mendekati eskalator.
2. Masuk ke area eskalator.
3. Berdiri pada anak tangga.
4. Bergerak mengikuti eskalator.
5. Tiba di lantai tujuan.
6. Melanjutkan berjalan.

Gunakan animasi visual dan mekanisme movement platform yang stabil.

Pastikan kamera mengikuti pemain dengan baik.

## 6. SISTEM LIFT

Buat lift dengan:
- Pintu otomatis.
- Interior kabin.
- Tombol pilihan lantai.
- Panel indikator lantai.
- Animasi membuka dan menutup pintu.
- Simulasi perpindahan vertikal.
- Sistem collision.

Pemain dapat menggunakan lift tanpa loading screen pada area yang sudah dimuat.

## 7. INDOOR NAVIGATION

Buat peta indoor Masjidil Haram.

Fitur:
- Mini-map setiap lantai.
- Floor selector.
- Marker pemain.
- Marker gerbang.
- Marker Mataf.
- Marker Safa–Marwah.
- Marker lift.
- Marker eskalator.
- Marker toilet.
- Marker tempat wudhu.
- Marker fasilitas Zamzam.
- Marker akses kursi roda.

Navigasi harus mempertimbangkan perbedaan elevasi.

Gunakan waypoint dan pathfinding berdasarkan lantai.

Jangan membuat jalur navigasi menembus dinding atau berpindah lantai tanpa akses vertikal.

## 8. INTERACTIVE FACILITIES

Tambahkan fasilitas yang bisa digunakan:

### Zamzam Station
Interaksi mengambil dan minum air Zamzam secara simulatif.

### Quran Shelves
Interaksi membuka materi edukatif Al-Qur'an.

### Shoe Storage
Interaksi menyimpan sandal virtual.

### Information Board
Interaksi membaca petunjuk lokasi.

### Rest Area
Interaksi duduk atau beristirahat.

### Ablution Area
Simulasi edukatif fasilitas wudhu pada lokasi yang tepat.

### Accessibility
Jalur akses untuk karakter pengguna kursi roda.

## 9. PRAYER AREA SYSTEM

Bangun zona shalat dengan:
- Penanda area shalat.
- Pola lantai.
- NPC jamaah.
- Jalur sirkulasi.
- Ruang untuk karakter.
- Suasana sesuai waktu.

Tambahkan animasi edukatif gerakan shalat yang sopan dan tidak berlebihan.

Simulasi tidak menggantikan ibadah nyata.

## 10. DYNAMIC CROWD

Buat keramaian NPC sesuai lokasi.

Kategori:
- Jamaah pria ihram.
- Jamaah wanita berhijab.
- Jamaah lansia.
- Jamaah pengguna kursi roda.
- Petugas kebersihan.
- Petugas keamanan.
- Tour Leader.

NPC dapat:
- Berjalan.
- Berhenti.
- Menunggu.
- Mengikuti jalur.
- Menggunakan eskalator.
- Menggunakan lift dalam simulasi sederhana.
- Menuju Mataf.
- Menuju area shalat.
- Menuju gerbang keluar.

Gunakan LOD dan crowd pooling.

## 11. MISSION SYSTEM

Tambahkan misi "Eksplorasi Interior Masjidil Haram".

Alur:
1. Pemain masuk melalui gerbang.
2. Mengikuti waypoint.
3. Menelusuri koridor.
4. Menggunakan eskalator.
5. Menuju area balkon.
6. Melihat Ka'bah dari lantai atas.
7. Turun menuju Mataf.
8. Menemui mutawwif.
9. Menyelesaikan tutorial navigasi.
10. Melanjutkan misi tawaf atau sa'i.

Sediakan opsi melewati bagian eksplorasi bagi pemain yang ingin langsung berlatih manasik.

## 12. BLENDER ASSET STRUCTURE

Buat aset:

- Haram_Interior_Floor.glb
- Haram_Columns.glb
- Haram_Arches.glb
- Haram_Ceiling.glb
- Haram_Stairs.glb
- Haram_Escalators.glb
- Haram_Elevators.glb
- Haram_Railings.glb
- Haram_DirectionalSigns.glb
- Haram_ZamzamStations.glb
- Haram_PrayerAreas.glb
- Haram_Furniture.glb

Semua aset memakai:
- Skala meter.
- Origin konsisten.
- UV mapping.
- Material PBR.
- Mesh optimization.
- Collision meshes.

## 13. REACT THREE FIBER SYSTEM

Gunakan TypeScript, Three.js, React Three Fiber, Drei, Rapier, dan Zustand.

Buat komponen:
- HaramInteriorWorld
- HaramFloorManager
- HaramVerticalNavigation
- EscalatorController
- ElevatorController
- IndoorWaypointSystem
- IndoorMinimap
- HaramInteractionManager
- PrayerAreaManager
- HaramCrowdManager
- HaramLightingManager

Pisahkan logika gameplay, arsitektur, collision, dan UI.

## 14. OPTIMASI

Implementasikan:
- Floor-based streaming.
- Frustum culling.
- GPU instancing.
- Texture atlas.
- Baked lighting.
- Level of detail.
- Simplified collision.
- Dynamic quality settings.

Jangan memuat seluruh lantai dan semua NPC dengan kualitas maksimal secara bersamaan.

## 15. ACCEPTANCE CRITERIA

Fitur dinyatakan berhasil apabila:
1. Pemain dapat memasuki interior Masjidil Haram.
2. Pemain dapat bergerak antararea yang sudah dimodelkan.
3. Pemain dapat menggunakan tangga.
4. Eskalator berfungsi.
5. Lift berfungsi.
6. Peta indoor menampilkan lokasi dan lantai.
7. Pemain dapat menemukan Mataf.
8. Pemain dapat menemukan area Safa–Marwah.
9. Sistem waypoint bekerja.
10. NPC tidak menembus dinding.
11. Semua karakter tetap tanpa wajah.
12. Bangunan menggunakan gaya brick-built.
13. Tawaf dan sa'i tetap berfungsi.
14. Game berjalan pada desktop dan smartphone.

## 16. INSTRUKSI IMPLEMENTASI

Lakukan pengembangan langsung pada proyek yang sudah ada.

Mulai dengan:
1. Audit model interior.
2. Tambahkan satu koridor lengkap.
3. Buat dua lantai yang terhubung.
4. Implementasikan satu eskalator.
5. Implementasikan satu lift.
6. Tambahkan waypoint.
7. Hubungkan ke Mataf.
8. Integrasikan sistem misi.
9. Uji kontrol dan collision.
10. Optimalkan performa.

Setelah vertical slice berfungsi, perluas ke seluruh bagian interior berdasarkan referensi yang tersedia.

Jangan membuat hanya mockup atau render.

Target akhir adalah interior Masjidil Haram bergaya construction-brick 3D yang interaktif, dapat dijelajahi, dan terhubung dengan seluruh dunia Umrah & Hajj Simulator.

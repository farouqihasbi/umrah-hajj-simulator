<!-- Prompt V1 (sistem karakter). Disimpan apa adanya dari tempelan pemilik proyek pada 2026-11-16; nomor versi dikonfirmasi pemilik proyek pada hari yang sama. -->
<!-- Keputusan pemilik proyek 2026-11-16 yang menyimpang dari teks ini: kepala tetap bola polos (bukan silinder). -->

# MASTER PROMPT — ADVANCED MALE & FEMALE CHARACTER SYSTEM
## UMRAH & HAJJ SIMULATOR 3D

### 1. TUJUAN

Bertindak sebagai Senior Blender Character Artist, Technical Animator, React Three Fiber Developer, dan Game Character Designer.

Kembangkan sistem karakter laki-laki dan perempuan pada Umrah & Hajj Simulator 3D menjadi karakter yang modular, dapat dikustomisasi, mempunyai animasi lengkap, dan terintegrasi dengan gameplay.

Jangan membangun ulang proyek.

Pertahankan seluruh sistem Player Mode, Tour Leader, Mutawwif, Explorer, Travel Manager, NPC, hotel, dan dunia Makkah–Madinah.

### 2. STANDAR KARAKTER

Gunakan gaya construction-brick minifigure 3D.

Semua karakter wajib:
- Tanpa wajah.
- Tanpa mata.
- Tanpa hidung.
- Tanpa mulut.
- Tanpa alis.
- Tanpa ekspresi wajah tercetak.
- Kepala berbentuk silinder.
- Tangan berbentuk capit.
- Lengan dan kaki bergaya balok.
- Material plastik PBR.
- Proporsi tubuh konsisten.
- Animasi sesuai struktur sendi mainan.

Gunakan desain karakter balok orisinal untuk kebutuhan komersial.

### 3. MALE PLAYER CHARACTER

Buat karakter laki-laki dengan variasi:

**Body**
- Standard body.
- Slim body.
- Broad body.
- Elderly body variation.
- Different character heights.

**Head**
- Faceless cylindrical head.
- Multiple skin tone materials.
- Short hair.
- Medium hair.
- Bald variant.

**Clothing**
- White ihram.
- White thobe.
- Beige thobe.
- Muslim shirt.
- Travel shirt.
- Travel uniform.
- Tour Leader uniform.

**Accessories**
- Pilgrim ID card.
- Sling bag.
- Backpack.
- Luggage.
- Sandals.
- Travel documents.
- Shopping bags.

Saat ihram, karakter laki-laki menggunakan dua lembar kain ihram putih dan tidak memakai penutup kepala.

Hindari celana, pakaian berjahit yang membentuk tubuh, serta sepatu tertutup dalam visual keadaan ihram. Terapkan detail berdasarkan panduan manasik yang tervalidasi.

### 4. FEMALE PLAYER CHARACTER

Buat karakter perempuan dengan variasi:

**Body**
- Standard body.
- Slim body.
- Broad body.
- Elderly body variation.
- Multiple heights.

**Head**
- Faceless cylindrical head.
- Multiple skin tone materials.
- Hijab attachment system.

**Hijab Options**
- Long hijab.
- Medium hijab.
- Khimar.
- Simple rectangular hijab.
- Travel hijab.
- Instant hijab.

**Clothing**
- White abaya.
- Black abaya.
- Beige abaya.
- Grey abaya.
- Loose gamis.
- Travel outfit.
- Female Tour Leader uniform with hijab.

**Accessories**
- Small handbag.
- Sling bag.
- Luggage.
- Pilgrim ID card.
- Comfortable footwear.
- Shopping bags.

Hijab wajib menutupi rambut.

Pakaian harus longgar, sopan, dan sesuai konteks perjalanan ibadah.

Jangan menggambarkan pakaian ihram perempuan sebagai dua lembar kain ihram laki-laki.

### 5. CLOTHING CUSTOMIZATION SYSTEM

Buat sistem penggantian pakaian secara modular.

Kategori:
- Ihram.
- Daily Wear.
- Hotel Wear.
- Travel Wear.
- Ziarah Wear.
- Tour Leader Uniform.
- Mutawwif Outfit.

Pemain dapat mengganti pakaian melalui menu Character Customization atau di kamar hotel.

Perubahan pakaian wajib mengikuti konteks manasik.

Jangan membiarkan sistem mengganti pakaian secara otomatis hanya berdasarkan lokasi tanpa mempertimbangkan status ihram.

### 6. CHARACTER ANIMATION SYSTEM

Tambahkan animasi:

**Basic**
- Idle.
- Walk.
- Jog.
- Turn.
- Sit.
- Stand.
- Wave.
- Point.

**Pilgrimage**
- Tawaf walking.
- Sa'i walking.
- Standing for educational ritual simulation.
- Following mutawwif.
- Group movement.
- Resting.

**Travel**
- Carry luggage.
- Pull suitcase.
- Board bus.
- Exit bus.
- Use lift.
- Open hotel door.
- Check-in.
- Shopping.
- Carry bags.

**Tour Leader**
- Raise group flag.
- Brief group.
- Point direction.
- Check manifest.
- Wait for pilgrims.

### 7. CHARACTER CREATOR UI

Buat halaman Create Character dengan:

- Model karakter 3D di tengah.
- Rotasi 360 derajat.
- Pilihan karakter laki-laki/perempuan.
- Warna tubuh.
- Variasi tinggi.
- Variasi pakaian.
- Variasi hijab.
- Variasi rambut pria.
- Aksesori.
- Nama karakter.
- Tombol Save.
- Tombol Start Game.

Tampilan harus responsif di desktop dan HP.

### 8. CHARACTER INVENTORY

Hubungkan karakter dengan inventory.

Item:
- Ihram.
- Gamis.
- Abaya.
- Hijab.
- Sandal.
- Koper.
- Tas.
- ID card.
- Barang belanja.

Pakaian dapat dipilih dari inventory.

Barang bawaan ditampilkan pada karakter ketika digunakan.

### 9. CHARACTER ROLE INTEGRATION

Gunakan sistem karakter yang sama untuk:

**Jamaah**
- Ihram.
- Pakaian perjalanan.
- Pakaian hotel.
- Pakaian ziarah.

**Tour Leader**
- Seragam travel.
- ID card.
- Bendera rombongan.

**Mutawwif**
- Pakaian pembimbing.
- ID card.
- Animasi edukasi.

**Explorer**
- Pakaian perjalanan.
- Tas.
- Perlengkapan eksplorasi.

**Travel Manager**
- Pakaian kerja atau pakaian perjalanan.
- Tablet atau perangkat virtual.

Setiap role menggunakan humanoid rig yang sama jika kompatibel.

### 10. BLENDER MODELING

Buat aset modular dalam Blender.

Struktur:
- BaseCharacterMale
- BaseCharacterFemale
- MaleHead
- FemaleHead
- MaleHair
- FemaleHijab
- MaleIhram
- FemaleAbaya
- TravelClothing
- Accessories
- CharacterRig
- AnimationClips

Gunakan:
- PBR materials.
- UV mapping.
- Mesh optimization.
- Animation rigging.
- Simple cloth secondary motion.
- LOD models.
- GLB export.

Pastikan material dan bentuk tidak mengalami clipping saat animasi.

### 11. REACT THREE FIBER IMPLEMENTATION

Bangun komponen:

- CharacterCreator
- CharacterPreview
- CharacterController
- ClothingManager
- AccessoryManager
- AnimationController
- CharacterInventory
- NPCCharacterFactory
- CharacterSaveSystem

Gunakan:
- React Three Fiber.
- Drei.
- Zustand.
- Rapier.
- GLTFLoader.
- AnimationMixer.

Pertahankan kompatibilitas dengan sistem game yang sudah ada.

### 12. SAVE DATA

Simpan:
- Character ID.
- Gender selection.
- Skin tone.
- Body type.
- Height.
- Hair model.
- Hijab model.
- Clothing preset.
- Accessories.
- Role.
- Animation state.
- Inventory.

Gunakan local save untuk MVP dan dukung cloud save pada tahap lanjutan.

### 13. PERFORMANCE

Buat tiga tingkat kualitas:
- High-detail hero character.
- Medium-detail NPC.
- Low-detail crowd character.

Gunakan texture atlas, shared materials, LOD, dan GPU instancing bila memungkinkan.

Optimalkan karakter agar dapat ditampilkan bersama NPC lain tanpa penurunan performa drastis.

### 14. ACCEPTANCE CRITERIA

Pengembangan dinyatakan berhasil jika:

1. Pemain dapat memilih karakter laki-laki atau perempuan.
2. Semua karakter tetap tanpa wajah.
3. Pakaian laki-laki saat ihram sesuai ketentuan.
4. Perempuan memiliki pilihan hijab dan abaya.
5. Pemain dapat mengganti pakaian.
6. Karakter dapat diputar 360 derajat dalam Character Creator.
7. Animasi berjalan dan interaksi bekerja.
8. Pakaian tidak menembus tubuh.
9. Pilihan karakter tersimpan.
10. Karakter dapat digunakan pada semua Player Role.
11. Model dapat diekspor melalui Blender ke GLB.
12. Karakter tetap ringan untuk browser dan HP.

### 15. INSTRUKSI FINAL

Kembangkan sistem karakter yang sudah ada.

Jangan menghapus gameplay atau fitur sebelumnya.

Jangan mengganti gaya visual menjadi manusia realistis.

Pertahankan gaya toy-brick minifigure tanpa wajah.

Prioritaskan model laki-laki ihram dan perempuan berhijab terlebih dahulu.

Setelah kedua model berfungsi, tambahkan variasi pakaian, aksesori, animasi, dan integrasi semua role.

Target akhirnya adalah Character Customization System lengkap yang dapat digunakan di seluruh Umrah & Hajj Simulator 3D.

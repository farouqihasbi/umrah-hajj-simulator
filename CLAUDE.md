# Umrah & Hajj Simulator 3D: instruksi pengembangan

Kembangkan repo ini menjadi satu dunia utuh tempat calon jamaah Indonesia berlatih
umrah dan haji, dari kedatangan sampai tawaf wada'. Banyak pengguna lansia dan
memakai HP Android kelas menengah.

## Cara kerja
- Kerjakan satu tahap per branch, sesuai nomor file di `prompts/`.
- Di akhir setiap tahap, laporkan hasil dan kekurangannya, lalu tunggu persetujuan saya.
- Setiap tahap selesai jika `bun test` dan build lulus, aturan baru punya test,
  dan ada screenshot (depan, atas, setinggi mata) untuk tampilan baru.
- Pertahankan stack dan pola repo: aturan murni di `logic/`, data di `data/`,
  tampilan di `render/` dan `ui/`.
- Hasil yang belum diukur atau dicoba ditulis "belum diuji".

## Ketepatan dan adab
- Setiap doa dan hukum menyimpan Arab, latin, arti, sumber, dan status "belum
  ditinjau" / "ditinjau pembimbing". Status hanya berubah berdasarkan jawaban
  pembimbing; materi yang belum ditinjau diberi label.
- Perbedaan pendapat ulama ditulis sebagai perbedaan, dengan sumbernya.
- Kisah Nabi dan sahabat disampaikan lewat narasi, teks, dan tempat saja.
- Tampilkan bahwa simulator ini alat belajar, bukan pengganti ibadah atau manasik.
- Kaligrafi ayat hanya dari file yang sudah saya periksa; sebelum itu pakai bidang
  kosong bertanda "perlu aset kaligrafi".

## Performa
Target 30 FPS, ukuran layar mulai 360 px, muatan awal maksimal 15 MB, sisanya per
zona. Kualitas grafis turun otomatis bila FPS di bawah target. Catat FPS beserta
perangkatnya.

## Acuan
- `docs/SPESIFIKASI.md`: dunia dan alur ritual. Baca saat mengerjakan lokasi atau ritual.
- `docs/ASET.md`: aturan Blender dan Rhino 9. Baca saat membuat model 3D.

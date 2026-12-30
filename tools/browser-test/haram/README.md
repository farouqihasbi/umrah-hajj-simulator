# Alat uji Masjidil Haram di Chrome

Butuh `playwright`. Jalankan dari folder ini, sesudah `bun run build` dan `bash layani.sh`.

| Perintah | Gunanya |
|---|---|
| `WAIT=45000 node foto.js hasil foto-abdullah.json 4173 1280 720` | foto dari kamera tetap. `WAIT` kurang dari 40 detik di mesin tanpa kartu grafis menghasilkan ruang yang belum selesai dimuat |
| `python3 lembar.py lembar.png a.png b.png` | gabungkan beberapa foto (butuh Pillow) |
| `node sapu.js titik.json 4173 high x 4` | segitiga per layar (ribuan) di tiap titik kali 8 arah; batasnya 300. Lebih dari 5 menit. Angka arah pertama bisa tercatat saat masih memuat: ukur ulang bila janggal. Kawasan lain: `MODE=madinahFree MUAT=45000` |
| `node rinci.js "luar gerbang"` | penyumbang segitiga terbesar di satu titik `titik.json`; ulangi bila angkanya jauh lebih kecil dari `sapu.js`, artinya modelnya belum selesai dimuat |
| `node ap3.js interior umrah sai` | jalankan misi otomatis sampai selesai |
| `node jalan.js rute-pintu.json` | jalan otomatis lewat pintu; juga `rute-eskalator.json`, `rute-dinding.json`, `rute-lantai-atas.json`, `rute-tangga.json`, `rute-basemen.json`, `rute-gerbang-1.json` , `rute-gerbang.json` (semua gerbang bangunan utama), `rute-menara.json`, `rute-ajyad.json`, `rute-masaa.json` dan `rute-jalur-ajyad.json`, `rute-syubaikah.json`, `rute-gerbang-abdullah.json`, `rute-ujung-safa.json`, `rute-tempat-minum.json`, `rute-jembatan-pendek.json`, `rute-kubah-atap.json`, `rute-dinding-mataf.json`, `rute-atap-lama.json`, `rute-kompleks-utara.json`, `rute-pelataran-utara.json` |

`node adzan.js [port] [folder gambar]`: menguji suara adzan (waktu masuk, layar lafaz, jeda, henti, tidak berulang, gagal dimuat). Suaranya sendiri tetap harus didengarkan orang.

## Mengukur beban

```bash
node ukur.js low            # atau lite; port bawaan 4173
HANYA=mataf,quba node ukur.js low
```

Mencetak unduhan, panggilan gambar, segitiga, memori gambar, dan kerja skrip per gambar di delapan tempat. Pakai untuk membandingkan dua versi di mesin yang sama, bukan sebagai FPS HP.

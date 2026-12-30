/** paling lama segini (detik) peta sinar tabrakan boleh tertinggal dari benda yang bergerak, misalnya pintu lift di atap */
export const SEGAR_TIAP = 0.25

/**
 * Peta sinar (dipakai kamera supaya tidak menembus dinding) dulu disusun ulang pada setiap gambar untuk ribuan dinding yang diam.
 * Cukup disusun ulang bila jumlah bendanya berubah, atau bila sudah `SEGAR_TIAP` detik.
 */
export const perluSegar = (jumlah: number, jumlahLalu: number, detik: number) => jumlah !== jumlahLalu || detik >= SEGAR_TIAP

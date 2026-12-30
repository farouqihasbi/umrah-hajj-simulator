// Halaman pembuka (tanpa rendering): siapa yang melihatnya, dan gambar mana yang tampil saat digulir.

/**
 * Benar bila halaman pembuka yang tampil, bukan langsung permainan.
 * Hanya untuk yang belum pernah membuka permainan di perangkat ini; `?beranda=1` selalu membukanya.
 *
 * Fungsi ini juga ditulis ke kepala halaman (app/layout.tsx) supaya pemain lama tidak sempat melihat halaman pembuka,
 * jadi isinya TIDAK BOLEH memakai apa pun dari luar fungsi.
 */
export function bukaBeranda(search: string, hash: string, simpanan: string | null, aplikasi: boolean, kunciAlat: string[]): boolean {
  const q = new URLSearchParams(search)
  if (kunciAlat.some((k) => q.has(k))) return false
  if (q.get('beranda')) return true
  return !simpanan && !aplikasi && !hash.startsWith('#pindah=')
}

const jepit = (v: number) => Math.max(0, Math.min(1, v))
/** nomor gambar (mulai 0) untuk posisi gulir 0..1 */
export const bingkaiKe = (p: number, jumlah: number) => Math.round(jepit(p) * (jumlah - 1))
/** nomor babak yang sedang dibaca; `mulai` = posisi gulir awal tiap babak, urut naik */
export const babakKe = (p: number, mulai: readonly number[]) => Math.max(0, mulai.filter((m) => jepit(p) >= m).length - 1)
/** gambar terdekat yang sudah termuat, atau -1 bila belum ada */
export function terdekat(ke: number, termuat: readonly boolean[]): number {
  for (let d = 0; d < termuat.length; d++) {
    if (termuat[ke - d]) return ke - d
    if (termuat[ke + d]) return ke + d
  }
  return -1
}
/** urutan memuat: jarang dulu ke seluruh putaran, lalu dirapatkan, supaya gulir pertama sudah bergerak penuh */
export function urutanMuat(jumlah: number, jarak = 8): number[] {
  const hasil = new Set<number>()
  for (let j = jarak; j >= 1; j = Math.floor(j / 2)) for (let i = 0; i < jumlah; i += j) hasil.add(i)
  return [...hasil]
}
/** seberapa terang kata ke-i dari n kata pada posisi gulir p (0 redup, 1 terang); kata menyala berurutan dan sedikit bertumpuk */
export function nyalaKata(p: number, i: number, n: number, tumpuk = 4): number {
  return jepit((jepit(p) * (n + tumpuk) - i) / tumpuk)
}
/** kemajuan 0..1 bagian yang menempel di layar: atas = jarak sisi atasnya dari puncak layar */
export const majuGulir = (atas: number, tinggi: number, layar: number) => jepit(-atas / Math.max(1, tinggi - layar))
/** jari-jari bukaan lingkaran (0..1): penuh, menyempit menjadi cincin, tertahan sebentar, lalu menutup */
export function bukaan(p: number, cincin = 0.24): number {
  const t = jepit(p), halus = (x: number) => x * x * (3 - 2 * x)
  if (t < 0.55) return 1 - (1 - cincin) * halus(t / 0.55)
  return t < 0.8 ? cincin : cincin * (1 - halus((t - 0.8) / 0.2))
}

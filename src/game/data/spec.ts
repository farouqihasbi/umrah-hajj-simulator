/** kebutuhan perangkat yang ditampilkan ke pemain. RAM dan tahun HP masih PERKIRAAN: belum diuji di banyak HP sungguhan. */
export interface SpecRow { item: string; min: string; best: string }
export const SPEC: SpecRow[] = [
  { item: 'HP Android', min: 'Android 10, RAM 4 GB', best: 'Android 12 ke atas, RAM 6 GB ke atas' },
  { item: 'iPhone', min: 'iOS 15', best: 'iPhone 12 ke atas' },
  { item: 'Laptop', min: 'RAM 4 GB, grafis bawaan', best: 'RAM 8 GB' },
  { item: 'Browser', min: 'Chrome atau Safari yang mendukung grafis 3D (WebGL 2)', best: 'Chrome atau Safari versi terbaru' },
  { item: 'Internet', min: '4G', best: 'Wi-Fi atau 4G stabil' },
  { item: 'Kuota', min: 'Sekitar 10 MB untuk mulai bermain', best: 'Sekitar 15 MB untuk semua tempat, cukup sekali unduh' },
]
export const SPEC_URL = 'https://simulator.kloterin.id'
export const TIPS = [
  'Tutup aplikasi lain sebelum bermain.',
  'Matikan mode hemat daya di pengaturan HP, karena mode itu memperlambat gambar.',
  'Perbarui Chrome atau Safari.',
  'Kalau masih tersendat, pilih kualitas "Sangat ringan" dan jamaah "Sepi" di Pengaturan.',
]
/** teks untuk dibagikan ke jamaah, mis. lewat WhatsApp */
export function specText(): string {
  return ['*Umrah & Hajj Simulator 3D*', SPEC_URL, '', '*Spesifikasi perangkat*', ...SPEC.map((r) => `• ${r.item}\n  Minimum: ${r.min}\n  Disarankan: ${r.best}`), '', '*Supaya lancar*', ...TIPS.map((t) => `• ${t}`), '', 'HP di bawah spesifikasi ini tetap boleh mencoba. Tampilannya disederhanakan otomatis.'].join('\n')
}

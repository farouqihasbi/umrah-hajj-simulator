/**
 * Arahan singkat yang muncul saat tawaf dan sa'i. Semuanya BELUM DITINJAU pembimbing manasik dan ikut didaftar di
 * docs/TINJAUAN.md; status materi ini mengikuti kesalahan dan topik yang dirujuk `terkait`.
 */
export const ARAHAN = {
  masukHijir: { title: 'Anda masuk Hijir Ismail', body: "Hijir termasuk bagian Ka'bah. Keluarlah lewat celah yang sama, lalu memutar di luar dinding lengkung. Bila diteruskan ke celah seberang, putaran ini tidak dihitung.", terkait: 'S-hijir' },
  putaranBatal: { title: 'Putaran tadi tidak dihitung', body: 'Karena memotong lewat Hijir Ismail. Ulangi putaran ini mulai dari garis Hajar Aswad, di luar dinding Hijir.', terkait: 'S-hijir' },
  tawafBebas: { title: 'Tawaf tujuh putaran selesai', body: 'Setelah tawaf dianjurkan shalat dua rakaat di belakang Maqam Ibrahim. Anda kembali menjelajah bebas.', terkait: 'M-tawaf' },
  saiBebas: { title: "Sa'i tujuh lintasan selesai", body: "Sa'i berakhir di Marwah. Dalam umrah, setelah ini tahallul. Anda kembali menjelajah bebas.", terkait: 'M-sai' },
  lampuHijau: { title: 'Area lampu hijau', body: 'Area lampu hijau: laki-laki disunnahkan berlari kecil (tahan Shift atau tombol lari).', terkait: 'P-hijau' },
} as const
export const arahanCard = (id: keyof typeof ARAHAN): { title: string; body: string } => ({ title: ARAHAN[id].title, body: ARAHAN[id].body })

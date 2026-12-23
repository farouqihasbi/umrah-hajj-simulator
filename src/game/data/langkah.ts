import type { LangkahId } from '../logic/langkah'

/**
 * Isi panel "Langkah umrah": tiap langkah hanya MERUJUK materi yang sudah ada (buku doa, panduan pria/wanita, kesalahan, kedudukan amalan),
 * jadi tidak ada teks agama baru di sini dan status peninjauannya mengikuti materi asalnya.
 */
export interface Langkah {
  id: LangkahId
  judul: string
  /** butir di KEDUDUKAN_UMRAH (data/panduan.ts) yang menyebut kedudukan langkah ini */
  kedudukan: { jenis: 'rukun' | 'wajib' | 'sunnah'; butir: string }
  /** kunci DUAS (data/duas.ts) */
  duas: string[]
  /** id PANDUAN (data/panduan.ts) */
  panduan: string[]
  /** id KESALAHAN (data/kesalahan.ts): cara yang benar beserta dalilnya */
  alasan: string[]
}
export const LANGKAH: Langkah[] = [
  { id: 'ihram', judul: 'Ihram dari miqat', kedudukan: { jenis: 'rukun', butir: 'Ihram (niat)' }, duas: ['niat', 'talbiyah'], panduan: ['pakaian', 'talbiyah'], alasan: ['miqat'] },
  { id: 'tawaf', judul: 'Tawaf tujuh putaran', kedudukan: { jenis: 'rukun', butir: 'Tawaf tujuh putaran' }, duas: ['istilam', 'yamani', 'umum'], panduan: ['idhtiba', 'ramal', 'padat'], alasan: ['mulaiTawaf', 'arah', 'hijir', 'kurangTawaf'] },
  { id: 'maqam', judul: 'Shalat dua rakaat', kedudukan: { jenis: 'sunnah', butir: 'Shalat dua rakaat setelah tawaf' }, duas: ['maqam'], panduan: [], alasan: ['lewatMaqam'] },
  { id: 'zamzam', judul: 'Minum air Zamzam', kedudukan: { jenis: 'sunnah', butir: 'Minum air Zamzam' }, duas: ['zamzam'], panduan: [], alasan: [] },
  { id: 'sai', judul: "Sa'i tujuh lintasan", kedudukan: { jenis: 'rukun', butir: "Sa'i tujuh lintasan" }, duas: ['safa', 'bukit', 'hijau', 'saiumum'], panduan: ['hijau'], alasan: ['mulaiMarwah', 'balikSai', 'kurangSai'] },
  { id: 'tahallul', judul: 'Tahallul', kedudukan: { jenis: 'rukun', butir: 'Mencukur atau memotong rambut' }, duas: [], panduan: ['tahallul'], alasan: ['urutan'] },
]

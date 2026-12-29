/**
 * Pindah alamat (2026-12-29): manasik.kloterin.id menjadi simulator.kloterin.id.
 * Simpanan peramban terikat pada alamat, jadi progres pemain dibawa lewat bagian `#` di tautan.
 * Bagian itu tidak pernah dikirim ke server.
 */
export const ALAMAT = 'simulator.kloterin.id'
export const ALAMAT_LAMA = 'manasik.kloterin.id'
const KUNCI = '#pindah='
/** simpanan wajar jauh di bawah ini; yang lebih besar tidak dibawa supaya tautannya tetap bisa dibuka */
const MAKS = 500_000

/** tautan ke alamat baru, dengan pertanyaan URL dan simpanan pemain */
export function tautanPindah(search: string, simpanan: string | null): string {
  const isi = simpanan ? encodeURIComponent(simpanan) : ''
  return `https://${ALAMAT}/${search}${isi && isi.length <= MAKS ? KUNCI + isi : ''}`
}
/** simpanan di dalam `#pindah=`, atau null bila tidak ada atau rusak */
export function bacaPindahan(hash: string): string | null {
  if (!hash.startsWith(KUNCI) || hash.length > MAKS + KUNCI.length) return null
  try {
    const teks = decodeURIComponent(hash.slice(KUNCI.length)), isi = JSON.parse(teks)
    return isi && typeof isi.version === 'number' && isi.state && typeof isi.state === 'object' && !Array.isArray(isi.state) ? teks : null
  } catch { return null }
}
/** benar bila belum ada yang selesai di simpanan ini, sehingga aman diganti dengan simpanan dari alamat lama */
export function belumAdaProgres(simpanan: string | null): boolean {
  if (!simpanan) return true
  try {
    const s = JSON.parse(simpanan).state ?? {}
    const terisi = (v: unknown): boolean => Array.isArray(v) ? v.length > 0 : !!v && typeof v === 'object' ? Object.values(v).some(terisi) : false
    return !s.cert && !s.notes && !terisi(s.progress) && !s.journey?.done?.length && !s.learned?.length
  } catch { return true }
}

import { SAVE_KEY } from '../config/build'
import { ALAMAT, ALAMAT_LAMA, bacaPindahan, belumAdaProgres, tautanPindah } from '../logic/pindahAlamat'

/** tanda bahwa simpanan dari alamat lama sudah pernah dipindahkan, supaya ikon lama tidak menimpa progres baru */
const SUDAH = 'umrah-hajj-sim-pindah'

/**
 * Dijalankan sebelum permainan dimuat. Hasil `true`: halaman sedang berpindah ke alamat baru.
 * Tanpa sinyal, atau bila alamat baru tidak terjangkau, permainan tetap dibuka di alamat lama.
 */
export async function pindahAlamat(): Promise<boolean> {
  try {
    if (location.hostname === ALAMAT_LAMA) {
      if (!navigator.onLine) return false
      const batas = new AbortController(), jam = setTimeout(() => batas.abort(), 5000)
      try { await fetch(`https://${ALAMAT}/manifest.webmanifest`, { mode: 'no-cors', cache: 'no-store', signal: batas.signal }) } finally { clearTimeout(jam) }
      location.replace(tautanPindah(location.search, localStorage.getItem(SAVE_KEY)))
      return true
    }
    const bawaan = bacaPindahan(location.hash)
    if (location.hash.startsWith('#pindah=')) history.replaceState(null, '', location.pathname + location.search)
    if (bawaan && !localStorage.getItem(SUDAH)) {
      if (belumAdaProgres(localStorage.getItem(SAVE_KEY))) localStorage.setItem(SAVE_KEY, bawaan)
      localStorage.setItem(SUDAH, '1')
    }
  } catch { /* tanpa jaringan atau tanpa izin penyimpanan: permainan dibuka seperti biasa */ }
  return false
}

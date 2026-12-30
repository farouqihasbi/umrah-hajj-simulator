'use client'
import { SAVE_KEY } from '@/game/config/build'

/** kesalahan tak terduga: tanpa layar ini pemain hanya melihat pesan bahasa Inggris dan tidak punya jalan keluar */
export default function ErrorScreen() {
  const again = () => window.location.assign('/app')
  const reset = () => {
    if (!window.confirm('Semua progres dan catatan jurnal di perangkat ini akan dihapus. Lanjutkan?')) return
    localStorage.removeItem(SAVE_KEY); again()
  }
  return (
    <main className="game">
      <div className="overlay">
        <div className="panel menu" role="alert">
          <h1>Permainan berhenti</h1>
          <p className="lead">Ada kesalahan. Progres Anda di perangkat ini masih tersimpan.</p>
          <button className="btn primary big" onClick={again}>Buka lagi</button>
          <p className="note">Bila tetap berhenti, mulai dari awal:</p>
          <button className="btn" onClick={reset}>Hapus progres dan mulai baru</button>
        </div>
      </div>
    </main>
  )
}

import { HASH_MAIN } from '@/game/logic/masuk'
import './landing.css'

const MODE = [
  ['Belajar', 'Dipandu langkah demi langkah, lengkap dengan penanda dan penjelasan.'],
  ['Manasik', 'Berlatih seperti praktik sebenarnya, tanpa petunjuk. Bila keliru, dijelaskan cara memperbaikinya.'],
  ['Game', 'Kumpulkan skor, bintang, dan lencana. Bermain bergantian bersama rombongan.'],
  ['Jelajah', 'Berjalan bebas untuk mengenal tempat-tempatnya.'],
]
const URUTAN = ['Miqat di Bir Ali', 'Perjalanan ke Makkah', 'Tawaf tujuh putaran', 'Maqam Ibrahim dan Zamzam', "Sa'i tujuh lintasan", 'Tahallul']

const Mulai = () => <a className="lp-cta" href={HASH_MAIN}>Mulai simulasi</a>

export default function Landing() {
  return (
    <main className="lp">
      <header className="lp-hero">
        <img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} />
        <h1>Umrah &amp; Hajj Simulator 3D</h1>
        <p>Kenali tempat dan urutan ibadah sebelum berangkat, langsung dari HP atau komputer.</p>
        <Mulai />
        <small>Tanpa perlu memasang aplikasi</small>
      </header>
      <section>
        <h2>Apa itu simulator ini?</h2>
        <p>Latihan manasik umrah dalam dunia 3D berbahasa Indonesia: dari Masjidil Haram sampai ziarah ke Masjid Nabawi dan tempat bersejarah di Madinah. Ada panduan untuk pria dan wanita, serta latihan awal haji.</p>
      </section>
      <section>
        <h2>Pilih cara berlatih</h2>
        <ul className="lp-cards">{MODE.map(([nama, isi]) => <li key={nama}><h3>{nama}</h3><p>{isi}</p></li>)}</ul>
      </section>
      <section>
        <h2>Urutan yang dilatih</h2>
        <ol className="lp-steps">{URUTAN.map((u) => <li key={u}>{u}</li>)}</ol>
      </section>
      <footer>
        <Mulai />
        <p>Ini alat belajar, bukan pengganti ibadah atau bimbingan pembimbing manasik. Doa dan penjelasan hukum di dalamnya belum ditinjau pembimbing manasik.</p>
      </footer>
    </main>
  )
}

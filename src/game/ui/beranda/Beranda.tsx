'use client'
import { useEffect, useState } from 'react'
import { CARA, TANYA, fotoUrl } from '../../data/beranda'
import { SPEC, TIPS } from '../../data/spec'
import { Tempat, Urutan, Waktu } from './Bagian'
import { Kalimat, Pembuka } from './Pembuka'
import { Putaran } from './Putaran'

export type Tujuan = 'menu' | 'belajar' | 'jelajah'

/** halaman pembuka simulator; `lanjut` = pemain sudah punya catatan latihan di perangkat ini */
export function Beranda({ mulai, lanjut }: { mulai: (t: Tujuan) => void; lanjut: boolean }) {
  const [turun, setTurun] = useState(false)
  useEffect(() => {
    const lihat = () => setTurun(window.scrollY > window.innerHeight * 0.6)
    lihat(); window.addEventListener('scroll', lihat, { passive: true })
    return () => window.removeEventListener('scroll', lihat)
  }, [])
  const utama = lanjut
    ? <button className="bd-btn utama" onClick={() => mulai('menu')}>Buka simulator</button>
    : <button className="bd-btn utama" onClick={() => mulai('belajar')}>Mulai latihan umrah</button>
  const kedua = lanjut ? null : <button className="bd-btn" onClick={() => mulai('jelajah')}>Jelajahi dulu</button>
  return (
    <div className="beranda">
      <header className={turun ? 'bd-kepala turun' : 'bd-kepala'}>
        <img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} />
        <button className={turun ? 'bd-btn kecil utama' : 'bd-btn kecil'} onClick={() => mulai('menu')}>Buka menu</button>
      </header>
      <main>
        <Pembuka tombol={<>{utama}{kedua}</>} />
        <Kalimat />
        <Putaran tombol={<>{utama}{kedua}</>} />
        <Waktu />
        <Urutan />
        <Tempat />

        <section className="bd-layar" aria-labelledby="bd-layar">
          <header className="bd-lebar"><h2 id="bd-layar">Begini tampilannya di HP dan laptop</h2><p>Ini layar simulator yang sebenarnya. Foto lain di halaman ini dirender dari model 3D yang sama dengan cahaya dan jumlah jamaah yang lebih banyak, supaya tempatnya mudah dikenali. Di HP, tampilannya lebih sederhana agar tetap lancar.</p></header>
          <div className="bd-alat-foto">
            <div className="laptop"><img src={fotoUrl('layar-laptop')} alt="Layar simulator di laptop: pemain berdiri di pelataran tawaf dengan petunjuk langkah" width={1440} height={900} loading="lazy" /></div>
            <div className="hp"><img src={fotoUrl('layar-hp')} alt="Layar simulator di HP dengan tombol jalan dan petunjuk langkah" width={824} height={1740} loading="lazy" /></div>
          </div>
        </section>

        <section className="bd-lebar bd-cara" aria-labelledby="bd-cara">
          <h2 id="bd-cara">Tiga cara memakainya</h2>
          <dl>{CARA.map((c) => <div key={c.nama}><dt>{c.nama}</dt><dd>{c.isi}</dd></div>)}</dl>
        </section>

        <section className="bd-lebar bd-alat" aria-labelledby="bd-alat">
          <div>
            <h2 id="bd-alat">Apakah HP saya kuat?</h2>
            <p>HP di bawah spesifikasi ini tetap boleh mencoba. Tampilannya disederhanakan otomatis bila tersendat.</p>
            <ul>{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <table>
            <thead><tr><th scope="col">Perangkat</th><th scope="col">Minimum</th><th scope="col">Disarankan</th></tr></thead>
            <tbody>{SPEC.map((r) => <tr key={r.item}><th scope="row">{r.item}</th><td data-kolom="Minimum">{r.min}</td><td data-kolom="Disarankan">{r.best}</td></tr>)}</tbody>
          </table>
        </section>

        <section className="bd-lebar bd-tanya" aria-labelledby="bd-tanya">
          <h2 id="bd-tanya">Yang sering ditanyakan</h2>
          <div>{TANYA.map((q) => <details key={q.t}><summary>{q.t}</summary><p>{q.j}</p></details>)}</div>
        </section>
      </main>
      <footer className="bd-kaki">
        <div className="bd-ajak">
          <svg viewBox="0 0 400 400" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <circle key={i} cx="200" cy="200" r={78 + i * 19} />)}</svg>
          <div><h2>Coba satu putaran hari ini</h2><p>Tanpa mendaftar dan tanpa memasang aplikasi.</p><div className="bd-tombol">{utama}{kedua}</div></div>
        </div>
        <p className="bd-lebar bd-kecil">Alat belajar, bukan pengganti ibadah atau bimbingan pembimbing manasik. Materi doa dan hukum belum ditinjau pembimbing manasik. Bangunan adalah pendekatan, bukan replika resmi. Film dan foto di halaman ini dirender dari model 3D simulator sendiri. Denah: © kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>.</p>
      </footer>
    </div>
  )
}

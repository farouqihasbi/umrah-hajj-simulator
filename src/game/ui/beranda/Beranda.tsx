'use client'
import { useState } from 'react'
import { TIMES, TIME_INFO, type TimeOfDay } from '../../config/timeOfDay'
import { ADEGAN, CARA, FOLDER, LANGKAH, TANYA, TEMPAT, TEMPAT_LAIN, waktuUrl } from '../../data/beranda'
import { DUA_LIST } from '../../data/duas'
import { SPEC, TIPS } from '../../data/spec'
import { DuaSource } from '../Review'
import { Putaran } from './Putaran'

export type Tujuan = 'menu' | 'belajar' | 'jelajah'

function Doa({ id }: { id: string }) {
  const d = DUA_LIST.find((x) => x.id === id)
  if (!d) return null
  return (
    <details className="bd-doa">
      <summary>{d.title}</summary>
      <div><p className="arabic" dir="rtl" lang="ar">{d.arabic}</p><p className="latin">{d.latin}</p><p className="meaning">{d.meaning}</p><DuaSource d={d} /></div>
    </details>
  )
}

function Waktu() {
  const [t, setT] = useState<TimeOfDay>('subuh')
  return (
    <section className="bd-waktu" aria-labelledby="bd-waktu">
      <div className="bd-lebar">
        <h2 id="bd-waktu">Lihat suasananya dari Subuh sampai larut malam</h2>
        <p>Cahaya, lampu masjid, dan ramainya jamaah ikut berubah. Di dalam simulator, waktunya juga bisa mengikuti jam Arab Saudi.</p>
        <div className="bd-jam" role="group" aria-label="Pilih waktu">{TIMES.map((x) => <button key={x} aria-pressed={x === t} onClick={() => setT(x)}>{TIME_INFO[x].label}</button>)}</div>
        <img src={waktuUrl(t)} alt={`Ka'bah dan pelataran tawaf pada waktu ${TIME_INFO[t].label}`} width={1200} height={750} loading="lazy" />
        <p className="bd-kecil">Ini perkiraan suasana, bukan jadwal shalat.</p>
      </div>
    </section>
  )
}

/** halaman pembuka simulator; `lanjut` = pemain sudah punya catatan latihan di perangkat ini */
export function Beranda({ mulai, lanjut }: { mulai: (t: Tujuan) => void; lanjut: boolean }) {
  const utama = lanjut
    ? <button className="bd-btn utama" onClick={() => mulai('menu')}>Buka simulator</button>
    : <button className="bd-btn utama" onClick={() => mulai('belajar')}>Mulai latihan umrah</button>
  const kedua = lanjut ? null : <button className="bd-btn" onClick={() => mulai('jelajah')}>Jelajahi dulu</button>
  const kepala = (
    <header className="bd-kepala">
      <img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} />
      <button className="bd-btn kecil" onClick={() => mulai('menu')}>Buka menu</button>
    </header>
  )
  return (
    <div className="beranda">
      <main>
        <Putaran kepala={kepala} tombol={<>{utama}{kedua}</>} />

        <section className="bd-lebar bd-urutan" aria-labelledby="bd-urutan">
          <h2 id="bd-urutan">Umrah utuh, dari miqat sampai tahallul</h2>
          <ol>
            {LANGKAH.map((l, i) => {
              const a = l.adegan && ADEGAN[l.adegan]
              return (
                <li key={l.judul} className={a ? '' : 'polos'}>
                  {a && <img src={`${FOLDER}/${a.gambar}.webp`} alt={a.alt} width={1200} height={750} loading="lazy" />}
                  <div><h3><span>{i + 1}</span>{l.judul}</h3><p>{l.isi}</p>{l.doa.map((d) => <Doa key={d} id={d} />)}</div>
                </li>
              )
            })}
          </ol>
          <p className="bd-kecil">Ada juga latihan urutan haji: Mina, Arafah, Muzdalifah, dan Jamarat.</p>
        </section>

        <Waktu />

        <section className="bd-lebar bd-tempat" aria-labelledby="bd-tempat">
          <h2 id="bd-tempat">Berjalan sampai Madinah dan Arafah</h2>
          <div className="bd-foto">{TEMPAT.map((t) => <figure key={t.nama}><img src={`${FOLDER}/${t.gambar}.webp`} alt={t.alt} width={1200} height={750} loading="lazy" /><figcaption><b>{t.nama}</b>{t.isi}</figcaption></figure>)}</div>
          <p>Bisa dikunjungi juga: {TEMPAT_LAIN.slice(0, -1).join(', ')}, dan {TEMPAT_LAIN.at(-1)}.</p>
        </section>

        <section className="bd-cara" aria-labelledby="bd-cara">
          <div className="bd-lebar">
            <h2 id="bd-cara">Tiga cara memakainya</h2>
            <dl>{CARA.map((c) => <div key={c.nama}><dt>{c.nama}</dt><dd>{c.isi}</dd></div>)}</dl>
          </div>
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
        <div className="bd-lebar">
          <h2>Coba satu putaran hari ini</h2>
          <p>Tanpa mendaftar dan tanpa memasang aplikasi.</p>
          <div className="bd-tombol">{utama}{kedua}</div>
          <p className="bd-kecil">Alat belajar, bukan pengganti ibadah atau bimbingan pembimbing manasik. Materi doa dan hukum belum ditinjau pembimbing manasik. Bangunan adalah pendekatan, bukan replika resmi. Semua gambar di halaman ini diambil dari dalam simulator. Denah: © kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>.</p>
        </div>
      </footer>
    </div>
  )
}

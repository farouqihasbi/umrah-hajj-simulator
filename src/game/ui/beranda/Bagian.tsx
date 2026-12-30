'use client'
import { useEffect, useRef, useState } from 'react'
import { TIMES, TIME_INFO } from '../../config/timeOfDay'
import { LANGKAH, TEMPAT, TEMPAT_LAIN, fotoUrl, hpUrl, waktuUrl, type Langkah } from '../../data/beranda'
import { DUA_LIST } from '../../data/duas'
import { bingkaiKe } from '../../logic/beranda'
import { DuaSource } from '../Review'
import { tenang, useGulir } from './gulir'

/** gambar yang memenuhi layar: HP mendapat potongan tegaknya sendiri */
export function Penuh({ nama, src, ...r }: { nama: string; src: string; alt: string; className?: string }) {
  return <picture><source media="(max-aspect-ratio: 1/1)" srcSet={hpUrl(nama)} /><img src={src} width={1440} height={900} loading="lazy" {...r} /></picture>
}

/** satu hari di Masjidil Haram: waktu berganti saat digulir, atau dengan menekan namanya */
export function Waktu() {
  const bagian = useRef<HTMLElement>(null), [ke, setKe] = useState(0)
  useGulir(bagian, (p, el) => { setKe(bingkaiKe(p, TIMES.length)); el.style.setProperty('--maju', String(p)) })
  const pergi = (i: number) => {
    const el = bagian.current!, r = el.getBoundingClientRect()
    window.scrollTo({ top: window.scrollY + r.top + (r.height - window.innerHeight) * (i / (TIMES.length - 1)), behavior: tenang() ? 'auto' : 'smooth' })
  }
  return (
    <section className="bd-waktu" ref={bagian} aria-labelledby="bd-waktu">
      <div className="bd-panggung">
        {TIMES.map((t, i) => <Penuh key={t} nama={`waktu-${t}`} className={i <= ke ? 'tampil' : ''} src={waktuUrl(t)} alt={i === ke ? `Ka'bah dan pelataran tawaf pada waktu ${TIME_INFO[t].label}` : ''} />)}
        <div className="bd-waktu-atas"><h2 id="bd-waktu">Satu hari di Masjidil Haram</h2><p>Cahaya, lampu masjid, dan ramainya jamaah berubah mengikuti jam Arab Saudi. Ini perkiraan suasana, bukan jadwal shalat.</p></div>
        <div className="bd-waktu-bawah">
          <p className="bd-waktu-nama" aria-live="polite">{TIME_INFO[TIMES[ke]].label}</p>
          <div className="bd-hari" role="group" aria-label="Pilih waktu">{TIMES.map((t, i) => <button key={t} aria-pressed={i === ke} onClick={() => pergi(i)}><i />{TIME_INFO[t].label}</button>)}</div>
        </div>
      </div>
    </section>
  )
}

/** lembar doa satu langkah: Arab, latin, arti, sumber, dan status peninjauan */
function LembarDoa({ l, tutup }: { l: Langkah; tutup: () => void }) {
  const d = useRef<HTMLDialogElement>(null)
  useEffect(() => { d.current?.showModal() }, [])
  return (
    <dialog ref={d} className="bd-lembar" aria-label={`Doa ${l.judul}`} onClose={tutup} onClick={(e) => { if (e.target === e.currentTarget) d.current?.close() }}>
      <div>
        <header><h2>{l.judul}</h2><button className="bd-btn kecil" onClick={() => d.current?.close()}>Tutup</button></header>
        {l.doa.map((id) => DUA_LIST.find((x) => x.id === id)).map((x) => x && <article key={x.id}><h3>{x.title}</h3><p className="arabic" dir="rtl" lang="ar">{x.arabic}</p><p className="latin">{x.latin}</p><p className="meaning">{x.meaning}</p><DuaSource d={x} /></article>)}
      </div>
    </dialog>
  )
}

/** lima langkah umrah: tiap langkah satu layar penuh yang menumpuk di atas langkah sebelumnya */
export function Urutan() {
  const bagian = useRef<HTMLElement>(null), kartu = useRef<(HTMLLIElement | null)[]>([]), [buka, setBuka] = useState<Langkah | null>(null)
  useGulir(bagian, () => {
    if (tenang()) return
    const y = window.innerHeight, atas = kartu.current.map((k) => k?.getBoundingClientRect().top ?? 0)
    kartu.current.forEach((k, i) => k?.style.setProperty('--tutup', String(i + 1 < atas.length ? Math.max(0, Math.min(1, 1 - atas[i + 1] / y)) : 0)))
  })
  return (
    <section className="bd-urutan" ref={bagian} aria-labelledby="bd-urutan">
      <header className="bd-lebar"><h2 id="bd-urutan">Umrah utuh, dari miqat sampai tahallul</h2><p>Lima langkah, dikerjakan berurutan. Ada juga latihan urutan haji: Mina, Arafah, Muzdalifah, dan Jamarat.</p></header>
      <ol>
        {LANGKAH.map((l, i) => (
          <li key={l.judul} ref={(e) => { kartu.current[i] = e }}>
            <div>
              <Penuh nama={l.gambar} src={fotoUrl(l.gambar)} alt={l.alt} />
              <div className="bd-langkah"><span>{i + 1}</span><div><h3>{l.judul}</h3><p>{l.isi}</p>{l.doa.length > 0 && <button className="bd-btn" onClick={() => setBuka(l)}>Baca doanya</button>}</div></div>
            </div>
          </li>
        ))}
      </ol>
      {buka && <LembarDoa l={buka} tutup={() => setBuka(null)} />}
    </section>
  )
}

/** tempat lain: di komputer bergeser ke samping saat digulir, di HP digeser dengan jari */
export function Tempat() {
  const bagian = useRef<HTMLElement>(null), rel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bagian.current!, r = rel.current!, lebar = window.matchMedia('(min-width: 861px) and (prefers-reduced-motion: no-preference)')
    const ukur = () => { const sisa = lebar.matches ? Math.max(0, r.scrollWidth - window.innerWidth) : 0; el.style.setProperty('--sisa', `${sisa}px`) }
    ukur(); const o = new ResizeObserver(ukur); o.observe(r); window.addEventListener('resize', ukur)
    return () => { o.disconnect(); window.removeEventListener('resize', ukur) }
  }, [])
  useGulir(bagian, (p, el) => el.style.setProperty('--maju', String(p)))
  return (
    <section className="bd-tempat" ref={bagian} aria-labelledby="bd-tempat">
      <div className="bd-geser">
        <header><h2 id="bd-tempat">Berjalan sampai Madinah dan Arafah</h2><p>Bisa dikunjungi juga: {TEMPAT_LAIN.slice(0, -1).join(', ')}, dan {TEMPAT_LAIN.at(-1)}.</p></header>
        <div className="bd-rel" ref={rel} tabIndex={0} role="group" aria-label="Foto tempat, geser ke samping">
          {TEMPAT.map((t) => <figure key={t.nama}><img src={fotoUrl(t.gambar)} alt={t.alt} width={1440} height={900} loading="lazy" /><figcaption><b>{t.nama}</b>{t.isi}</figcaption></figure>)}
        </div>
      </div>
    </section>
  )
}

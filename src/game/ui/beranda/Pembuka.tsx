'use client'
import { useEffect, useRef, useState } from 'react'
import { JUDUL, KALIMAT, filmUrl, fotoUrl, sampulUrl, type Ukuran } from '../../data/beranda'
import { bukaan, nyalaKata } from '../../logic/beranda'
import { Penuh } from './Bagian'
import { tenang, useGulir } from './gulir'

/**
 * Layar pertama: film dari Remotion memenuhi layar, lalu mengecil menjadi satu lingkaran berisi mataf dari atas saat digulir.
 * Hemat data atau gerak dikurangi: hanya gambar sampulnya.
 */
export function Pembuka({ tombol }: { tombol: React.ReactNode }) {
  const bagian = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null)
  const [ukuran, setUkuran] = useState<Ukuran | null>(null), [siap, setSiap] = useState(false), [jeda, setJeda] = useState(false)

  useEffect(() => {
    const hemat = !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData
    if (hemat || tenang()) return
    const m = window.matchMedia('(max-aspect-ratio: 1/1)'), pilih = () => { setSiap(false); setUkuran(m.matches ? 'tegak' : 'lebar') }
    pilih(); m.addEventListener('change', pilih)
    return () => m.removeEventListener('change', pilih)
  }, [])
  // film berhenti saat tidak terlihat, supaya baterai HP tidak terpakai
  useEffect(() => {
    const v = video.current; if (!v) return
    const lihat = new IntersectionObserver(([e]) => { if (e.isIntersecting && !jeda) void v.play().catch(() => {}); else v.pause() })
    lihat.observe(v)
    return () => lihat.disconnect()
  }, [ukuran, jeda])

  useGulir(bagian, (p, el) => {
    const diam = tenang()
    el.style.setProperty('--buka', String(diam ? 1 : bukaan(p))); el.style.setProperty('--teks', String(diam ? 1 : Math.max(0, 1 - p * 3.4)))
    el.style.setProperty('--atas', String(diam ? 0 : Math.max(0, Math.min(1, (p - 0.2) / 0.22))))
    el.classList.toggle('lewat', !diam && p > 0.28)
  })

  return (
    <section className="bd-pembuka" ref={bagian} aria-label="Pembuka">
      <div className="bd-panggung">
        <div className="bd-lubang">
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={sampulUrl('tegak')} />
            <img src={sampulUrl('lebar')} alt="Masjidil Haram dari atas menjelang magrib, dengan ribuan jamaah mengelilingi Ka'bah" width={1280} height={720} loading="lazy" />
          </picture>
          {ukuran && <video key={ukuran} ref={video} className={siap ? 'siap' : ''} src={filmUrl(ukuran)} muted loop playsInline autoPlay preload="auto" aria-hidden="true" onPlaying={() => setSiap(true)} />}
          <Penuh nama="atas" src={fotoUrl('atas')} className="atas" alt="" />
        </div>
        <svg className="bd-lingkar" aria-hidden="true"><circle cx="50%" cy="50%" r="50%" /></svg>
        <div className="bd-judul">
          <h1>{JUDUL.judul}</h1>
          <p>{JUDUL.isi}</p>
          <div className="bd-tombol">{tombol}</div>
        </div>
        {ukuran && <button className="bd-jeda" onClick={() => setJeda(!jeda)}>{jeda ? 'Putar film' : 'Hentikan film'}</button>}
      </div>
    </section>
  )
}

const KATA = KALIMAT.split(' ')
/** satu kalimat yang menyala kata demi kata */
export function Kalimat() {
  const bagian = useRef<HTMLElement>(null), kata = useRef<(HTMLSpanElement | null)[]>([])
  useGulir(bagian, (p) => { const diam = tenang(); kata.current.forEach((k, i) => { if (k) k.style.opacity = String(diam ? 1 : 0.16 + 0.84 * nyalaKata(p * 1.15, i, KATA.length)) }) })
  return (
    <section className="bd-kalimat" ref={bagian}>
      <p>{KATA.map((k, i) => <span key={i} ref={(e) => { kata.current[i] = e }}>{k} </span>)}</p>
    </section>
  )
}

'use client'
import { useEffect, useRef, useState } from 'react'
import type { Ukuran } from '../data/beranda'
import { FILM_BAB, filmBabUrl, nomorBab, sampulBabUrl } from '../data/filmBab'
import { CHAPTERS, chapterById } from '../logic/journey'
import { useGame } from '../state/store'

/** hemat data atau gerak dikurangi: cukup gambar diamnya */
const cukupGambar = () => !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Layar pembuka bab: film pendek berulang di belakang judul bab, sementara dunia bab itu dimuat di baliknya.
 * Tombol mulai langsung tersedia, jadi tidak ada yang harus ditunggu. Bila filmnya gagal dimuat, judul dan tombolnya tetap tampil.
 */
export function FilmBab() {
  const id = useGame((s) => s.journey.current), mulai = useGame((s) => s.mulaiBab), toMenu = useGame((s) => s.toMenu), set = useGame((s) => s.set)
  const [ukuran, setUkuran] = useState<Ukuran | null>(null), [film, setFilm] = useState(false), [siap, setSiap] = useState(false), [jeda, setJeda] = useState(false), [gagal, setGagal] = useState(false)
  const video = useRef<HTMLVideoElement>(null), tombol = useRef<HTMLButtonElement>(null), c = chapterById(id)
  useEffect(() => {
    const m = window.matchMedia('(max-aspect-ratio: 1/1)'), pilih = () => { setSiap(false); setUkuran(m.matches ? 'tegak' : 'lebar') }
    setFilm(!cukupGambar()); pilih(); m.addEventListener('change', pilih); tombol.current?.focus()
    return () => m.removeEventListener('change', pilih)
  }, [])
  useEffect(() => { const v = video.current; if (!v) return; if (jeda) v.pause(); else void v.play().catch(() => {}) }, [jeda, ukuran, film])
  if (!c) return null
  return (
    <div className="film-bab" role="dialog" aria-modal="true" aria-labelledby="film-bab-judul" aria-describedby="film-bab-isi" data-bab={c.id}>
      {ukuran && !gagal && <img key={`s${ukuran}`} src={sampulBabUrl(c.id, ukuran)} alt={FILM_BAB[c.id]} onError={() => setGagal(true)} />}
      {ukuran && film && !gagal && <video key={ukuran} ref={video} className={siap ? 'siap' : ''} src={filmBabUrl(c.id, ukuran)} muted loop playsInline autoPlay preload="auto" aria-hidden="true" onPlaying={() => setSiap(true)} onError={() => setFilm(false)} />}
      <div className="film-bab-isi">
        <p className="film-bab-no">Bab {nomorBab(c.id)} dari {CHAPTERS.length}</p>
        <h2 id="film-bab-judul">{c.title}</h2>
        <p id="film-bab-isi">{c.summary}</p>
        <div className="film-bab-tombol">
          <button ref={tombol} className="btn primary" onClick={mulai}>Mulai bab ini</button>
          <button className="btn" onClick={() => { toMenu(); set({ journeyOpen: true }) }}>Daftar bab</button>
          {film && siap && <button className="btn" onClick={() => setJeda(!jeda)}>{jeda ? 'Putar film' : 'Hentikan film'}</button>}
        </div>
        <p className="film-bab-ket">Alat belajar, bukan pengganti manasik. Filmnya dibuat dari model simulator ini.</p>
      </div>
    </div>
  )
}

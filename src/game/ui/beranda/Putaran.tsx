'use client'
import { useEffect, useRef, useState } from 'react'
import { BABAK, BINGKAI, bingkaiUrl, type Ukuran } from '../../data/beranda'
import { DUA_LIST } from '../../data/duas'
import { babakKe, bingkaiKe, terdekat, urutanMuat } from '../../logic/beranda'
import { DuaSource } from '../Review'

const MULAI = BABAK.map((b) => b.mulai)
const R = 40, KELILING = 2 * Math.PI * R

/**
 * Menggulir halaman menjalankan kamera satu putaran mengelilingi Ka'bah.
 * Gambarnya sudah jadi (bukan 3D langsung), supaya ringan di HP dan tidak menunggu dunia 3D dimuat.
 * Hemat data atau gerak dikurangi: hanya satu gambar per babak.
 */
export function Putaran({ tombol }: { tombol: React.ReactNode }) {
  const bagian = useRef<HTMLElement>(null), kanvas = useRef<HTMLCanvasElement>(null), jalur = useRef<SVGCircleElement>(null), titik = useRef<SVGGElement>(null)
  const [babak, setBabak] = useState(0)

  useEffect(() => {
    const el = bagian.current!, cv = kanvas.current!, ctx = cv.getContext('2d')!
    const tegak = window.matchMedia('(max-aspect-ratio: 1/1)'), tenang = window.matchMedia('(prefers-reduced-motion: reduce)')
    const hemat = !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData
    let gambar: HTMLImageElement[] = [], termuat: boolean[] = [], tampil = -1, kini = 0, raf = 0, hidup = true, seri = 0

    const tujuan = () => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight))) }
    const lukis = (paksa = false) => {
      // tanpa gerak: berhenti di gambar awal tiap babak
      const p = tenang.matches || hemat ? (MULAI[babakKe(kini, MULAI)] + (MULAI[babakKe(kini, MULAI) + 1] ?? 1)) / 2 : kini
      const n = terdekat(bingkaiKe(p, BINGKAI), termuat)
      if (n >= 0 && (paksa || n !== tampil)) {
        const g = gambar[n], s = Math.max(cv.width / g.naturalWidth, cv.height / g.naturalHeight), w = g.naturalWidth * s, h = g.naturalHeight * s
        ctx.drawImage(g, (cv.width - w) / 2, (cv.height - h) / 2, w, h); tampil = n
      }
      jalur.current?.setAttribute('stroke-dashoffset', String(KELILING * (1 - kini)))
      titik.current?.setAttribute('transform', `rotate(${-360 * kini} 50 50)`)
      setBabak(babakKe(kini, MULAI))
    }
    const jalan = () => {
      raf = 0
      const t = tujuan(), beda = t - kini
      kini = tenang.matches || Math.abs(beda) < 0.0008 ? t : kini + beda * 0.22
      lukis()
      if (kini !== t) minta()
    }
    const minta = () => { if (!raf) raf = requestAnimationFrame(jalan) }
    const ukur = () => { const d = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); lukis(true); minta() }
    const muat = async () => {
      const ini = ++seri, u: Ukuran = tegak.matches ? 'tegak' : 'lebar'
      gambar = []; termuat = Array(BINGKAI).fill(false); tampil = -1
      const daftar = tenang.matches || hemat ? MULAI.map((m, i) => bingkaiKe((m + (MULAI[i + 1] ?? 1)) / 2, BINGKAI)) : urutanMuat(BINGKAI)
      const satu = (i: number) => new Promise<void>((ok) => {
        const g = new Image(); g.decoding = 'async'
        g.onload = () => { if (hidup && ini === seri) { gambar[i] = g; termuat[i] = true; lukis(); cv.dataset.siap = String(termuat.filter(Boolean).length) } ok() }
        g.onerror = () => ok(); g.src = bingkaiUrl(u, i)
      })
      // empat unduhan sekaligus; gambar pertama didahulukan
      await satu(daftar[0])
      const sisa = daftar.slice(1)
      await Promise.all([0, 1, 2, 3].map(async () => { while (sisa.length && hidup && ini === seri) await satu(sisa.shift()!) }))
    }
    ukur()
    // baru diunduh saat hampir terlihat, supaya film pembuka tidak berebut jaringan
    let mulai = false
    const dekat = new IntersectionObserver(([e]) => { if (e.isIntersecting) { mulai = true; dekat.disconnect(); void muat() } }, { rootMargin: '150% 0px' })
    dekat.observe(el)
    const ganti = () => { if (mulai) void muat() }
    window.addEventListener('scroll', minta, { passive: true }); window.addEventListener('resize', ukur); tegak.addEventListener('change', ganti)
    return () => { hidup = false; cancelAnimationFrame(raf); window.removeEventListener('scroll', minta); window.removeEventListener('resize', ukur); tegak.removeEventListener('change', ganti); dekat.disconnect() }
  }, [])

  return (
    <section className="bd-putaran" ref={bagian} aria-label="Satu putaran mengelilingi Ka'bah">
      <div className="bd-panggung">
        <canvas ref={kanvas} className="bd-kanvas" role="img" aria-label="Pemandangan Masjidil Haram dilihat berkeliling dari Hajar Aswad" />
        <div className="bd-babak">
          {BABAK.map((b, i) => {
            const d = b.doa ? DUA_LIST.find((x) => x.id === b.doa) : undefined
            return (
              <div key={b.judul} className={i === babak ? 'bd-teks tampil' : 'bd-teks'} aria-hidden={i !== babak || undefined}>
                <h2>{b.judul}</h2>
                <p className={d ? 'bd-antar' : undefined}>{b.isi}</p>
                {d && <div className="bd-kutip"><p className="arabic" dir="rtl" lang="ar">{d.arabic}</p><p className="latin">{d.latin}</p><p>{d.meaning}</p><DuaSource d={d} /></div>}
                {i === BABAK.length - 1 && <div className="bd-tombol">{tombol}</div>}
              </div>
            )
          })}
        </div>
        <div className="bd-cincin" aria-hidden="true">
          <svg viewBox="0 0 100 100" width="76" height="76">
            <circle cx="50" cy="50" r={R} className="alur" />
            {/* dibalik tegak supaya tergambar berlawanan arah jarum jam, dari sisi Hajar Aswad */}
            <circle ref={jalur} cx="50" cy="50" r={R} className="isi" strokeDasharray={KELILING} strokeDashoffset={KELILING} transform="matrix(1 0 0 -1 0 100)" />
            <rect x="38" y="38" width="24" height="24" className="kabah" transform="rotate(45 50 50)" />
            <g ref={titik}><circle cx={50 + R} cy="50" r="6.5" className="titik" /></g>
          </svg>
          <span>{BABAK[babak].tempat}</span>
        </div>
      </div>
    </section>
  )
}

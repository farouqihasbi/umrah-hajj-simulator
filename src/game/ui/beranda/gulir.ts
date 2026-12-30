'use client'
import { useEffect, useRef, type RefObject } from 'react'
import { majuGulir } from '../../logic/beranda'

export const tenang = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** panggil `ubah` dengan kemajuan 0..1 bagian ini setiap kali halaman digulir atau diubah ukurannya, paling banyak sekali per gambar layar */
export function useGulir(bagian: RefObject<HTMLElement | null>, ubah: (p: number, el: HTMLElement) => void) {
  const simpan = useRef(ubah); simpan.current = ubah
  useEffect(() => {
    let raf = 0
    const jalan = () => {
      raf = 0; const el = bagian.current; if (!el) return
      const r = el.getBoundingClientRect()
      if (r.bottom > -window.innerHeight && r.top < window.innerHeight * 2) simpan.current(majuGulir(r.top, r.height, window.innerHeight), el)
    }
    const minta = () => { if (!raf) raf = requestAnimationFrame(jalan) }
    minta(); window.addEventListener('scroll', minta, { passive: true }); window.addEventListener('resize', minta)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', minta); window.removeEventListener('resize', minta) }
  }, [bagian])
}

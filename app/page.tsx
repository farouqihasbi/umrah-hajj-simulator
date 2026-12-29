'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { langsungMain } from '@/game/logic/masuk'
import Landing from '@/landing/Landing'

// Game hanya berjalan di browser (WebGL + WASM fisika), jadi tidak dirender di server.
const Game = dynamic(() => import('@/game/Game'), { ssr: false, loading: () => <div className="loading"><img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} />Memuat dunia 3D…</div> })

export default function Page() {
  const [main, setMain] = useState(false)
  useEffect(() => {
    const cek = () => langsungMain(window.location.search, window.location.hash, window.matchMedia('(display-mode: standalone)').matches)
    setMain(cek())
    // tombol kembali peramban: muat ulang supaya dunia 3D benar-benar dilepas
    const ubah = () => (cek() ? setMain(true) : window.location.reload())
    window.addEventListener('hashchange', ubah)
    return () => window.removeEventListener('hashchange', ubah)
  }, [])
  return main ? <Game /> : <Landing />
}

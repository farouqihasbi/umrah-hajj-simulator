'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { bacaTujuan, type Tujuan } from '@/game/logic/beranda'
import { pindahAlamat } from '@/game/state/pindah'
import { Memuat } from '@/game/ui/Memuat'

// Game hanya berjalan di browser (WebGL + WASM fisika), jadi tidak dirender di server.
const Game = dynamic(() => import('@/game/Game'), { ssr: false, loading: Memuat })

/** permainan: simulator.kloterin.id/app */
export default function Page() {
  const [tujuan, setTujuan] = useState<Tujuan | null>(null)
  useEffect(() => {
    void (async () => {
      const t = bacaTujuan(location.search)
      if (await pindahAlamat()) return
      // tanpa ?mulai=, supaya memuat ulang halaman kembali ke menu, bukan mengulang pilihan di halaman pembuka
      if (t !== 'menu') history.replaceState(null, '', location.pathname)
      setTujuan(t)
    })()
  }, [])
  return tujuan ? <Game tujuan={tujuan} /> : <Memuat />
}

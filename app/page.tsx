'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { TOOL_KEYS } from '@/game/config/alatUji'
import { SAVE_KEY } from '@/game/config/build'
import { bukaBeranda } from '@/game/logic/beranda'
import { pindahAlamat } from '@/game/state/pindah'
import { Beranda, type Tujuan } from '@/game/ui/beranda/Beranda'

const Memuat = () => <div className="loading"><img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} />Memuat dunia 3D…</div>
// Game hanya berjalan di browser (WebGL + WASM fisika), jadi tidak dirender di server.
const Game = dynamic(() => import('@/game/Game'), { ssr: false, loading: Memuat })

const simpanan = () => { try { return localStorage.getItem(SAVE_KEY) } catch { return null } }
const aplikasi = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

export default function Page() {
  const [tujuan, setTujuan] = useState<Tujuan | null>(null), [lanjut, setLanjut] = useState(false)
  const mulai = (t: Tujuan) => {
    document.documentElement.classList.remove('beranda-aktif')
    window.scrollTo(0, 0)
    // alamat tanpa ?beranda=1, supaya memuat ulang halaman kembali ke permainan
    if (location.search.includes('beranda=')) history.replaceState(null, '', location.pathname)
    setTujuan(t)
  }
  useEffect(() => {
    void (async () => {
      const search = location.search, hash = location.hash
      // di alamat lama: halaman berpindah dulu, jadi permainan tidak perlu dimuat
      if (await pindahAlamat()) return
      const isi = simpanan()
      setLanjut(!!isi)
      if (!bukaBeranda(search, hash, isi, aplikasi(), TOOL_KEYS)) setTujuan((t) => { if (!t) document.documentElement.classList.remove('beranda-aktif'); return t ?? 'menu' })
    })()
  }, [])
  if (tujuan) return <Game tujuan={tujuan} />
  // keduanya ada di halaman awal; kelas di <html> (ditentukan di app/layout.tsx) memilih mana yang terlihat
  return <><Beranda mulai={mulai} lanjut={lanjut} /><div className="menunggu"><Memuat /></div></>
}

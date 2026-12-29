'use client'
import dynamic from 'next/dynamic'
import { pindahAlamat } from '@/game/state/pindah'

// Game hanya berjalan di browser (WebGL + WASM fisika), jadi tidak dirender di server.
const Game = dynamic(async () => {
  // di alamat lama: halaman berpindah dulu, jadi permainan tidak perlu dimuat
  if (await pindahAlamat()) await new Promise(() => {})
  return import('@/game/Game')
}, { ssr: false, loading: () => <div className="loading"><img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} />Memuat dunia 3D…</div> })

export default function Page() {
  return <Game />
}

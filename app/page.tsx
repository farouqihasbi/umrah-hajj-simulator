'use client'
import { useEffect, useState } from 'react'
import { TOOL_KEYS } from '@/game/config/alatUji'
import { SAVE_KEY } from '@/game/config/build'
import { bukaBeranda, tautanMain } from '@/game/logic/beranda'
import { pindahAlamat } from '@/game/state/pindah'
import { Beranda } from '@/game/ui/beranda/Beranda'
import { Memuat } from '@/game/ui/Memuat'

const simpanan = () => { try { return localStorage.getItem(SAVE_KEY) } catch { return null } }

/** halaman utama: halaman pembuka. Permainannya ada di /app (app/app/page.tsx) */
export default function Page() {
  const [lanjut, setLanjut] = useState(false)
  useEffect(() => {
    void (async () => {
      const { pathname, search } = location
      if (await pindahAlamat()) return
      // tautan alat uji yang masih memakai alamat utama
      if (!bukaBeranda(pathname, search, TOOL_KEYS)) { location.replace(`/app${search}`); return }
      setLanjut(!!simpanan())
    })()
  }, [])
  // keduanya ada di halaman awal; kelas di <html> (ditentukan di app/layout.tsx) memilih mana yang terlihat
  return <><Beranda mulai={(t) => location.assign(tautanMain(t))} lanjut={lanjut} /><div className="menunggu"><Memuat /></div></>
}

'use client'
import { useEffect, useState } from 'react'
import { AUTOPILOT } from '../render/Player'

interface InstallEvent extends Event { prompt: () => Promise<void> }
type Saved = { n: number; dari: number } | null
let saved: Saved = null, install: InstallEvent | null = null, started = false
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((f) => f())

/** daftarkan service worker sekali; model 3D disimpan setelah permainan terbuka, kecuali pengguna menyalakan hemat data */
export function startOffline() {
  if (started || typeof navigator === 'undefined') return
  started = true
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e as InstallEvent; tell() })
  window.addEventListener('appinstalled', () => { install = null; tell() })
  if (AUTOPILOT || process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  sw.addEventListener('message', (e) => { if (e.data?.jenis === 'simpanan') { saved = { n: e.data.n, dari: e.data.dari }; tell() } })
  const hemat = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData
  sw.register('/sw.js').then(() => sw.ready).then((r) => { r.active?.postMessage('status'); if (!hemat) setTimeout(() => r.active?.postMessage('simpan'), 12000) }).catch(() => { /* peramban tanpa izin penyimpanan: permainan tetap jalan dengan internet */ })
}
const keepAll = () => navigator.serviceWorker?.ready.then((r) => r.active?.postMessage('simpan')).catch(() => {})

/** baris keadaan di menu utama: sudah bisa dipakai tanpa sinyal atau belum, dan cara memasang di HP */
export function OfflineNote() {
  const [, redraw] = useState(0), [online, setOnline] = useState(true), [help, setHelp] = useState(false)
  useEffect(() => {
    const f = () => redraw((n) => n + 1), o = () => setOnline(navigator.onLine)
    o(); listeners.add(f); window.addEventListener('online', o); window.addEventListener('offline', o)
    return () => { listeners.delete(f); window.removeEventListener('online', o); window.removeEventListener('offline', o) }
  }, [])
  const ready = !!saved && saved.n >= saved.dari
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  return (
    <div className="offline" data-luring={ready ? 'siap' : saved ? `${saved.n}/${saved.dari}` : '-'}>
      {(saved || !online) && <p className="note" role="status">{ready ? (online ? '✓ Sudah tersimpan di perangkat ini: tetap bisa dibuka saat sinyal lemah.' : '✓ Tanpa internet. Permainan memakai simpanan di perangkat ini.')
        : online ? `Menyimpan untuk dipakai saat sinyal lemah: ${saved!.n} dari ${saved!.dari} berkas. ` : 'Tanpa internet. Sebagian tempat mungkin belum tersimpan.'}
        {!ready && online && <button className="mini-btn" onClick={keepAll}>Simpan sekarang (±10 MB)</button>}</p>}
      {!standalone && install && <button className="btn" onClick={() => { void install?.prompt(); install = null; redraw((n) => n + 1) }}>Pasang di HP ini<small className="done-note">muncul sebagai ikon di layar utama</small></button>}
      {!standalone && !install && ios && <button className="btn" aria-expanded={help} onClick={() => setHelp(!help)}>Pasang di HP ini<small className="done-note">{help ? 'Tekan tombol Bagikan di Safari, lalu pilih "Tambah ke Layar Utama"' : 'lihat caranya'}</small></button>}
    </div>
  )
}

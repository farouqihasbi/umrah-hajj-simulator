'use client'
import { useState } from 'react'
import { SPEC, SPEC_URL, TIPS, specText } from '../data/spec'
import { deviceTier } from '../logic/device'
import { QUALITY, readDevice, useGame } from '../state/store'

function SpecTable() {
  return (
    <div className="spec">
      {SPEC.map((r) => (
        <section key={r.item}><h3>{r.item}</h3><dl><dt>Minimum</dt><dd>{r.min}</dd><dt>Disarankan</dt><dd>{r.best}</dd></dl></section>
      ))}
    </div>
  )
}
function Tips() {
  return <><h3 className="spec-tips">Supaya lancar</h3><ul className="help">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul></>
}

/** layar "Spesifikasi HP": hasil pemeriksaan perangkat ini, tabel kebutuhan, dan tombol berbagi */
export function SpecScreen() {
  const set = useGame((s) => s.set), quality = useGame((s) => s.quality)
  const [tier] = useState(() => deviceTier(readDevice())), [done, setDone] = useState('')
  const copy = async () => {
    try { await navigator.clipboard.writeText(specText()); setDone('Sudah disalin.') } catch { setDone('Belum bisa menyalin otomatis di browser ini.') }
  }
  return (
    <div className="overlay book-overlay on-top guide">
      <div className="panel book learn" role="dialog" aria-label="Spesifikasi perangkat">
        <div className="book-head"><h2>Spesifikasi perangkat</h2><button className="btn primary" onClick={() => set({ specOpen: false })}>Tutup</button></div>
        <p className="lead" data-perangkat={tier}>{tier === 'pas' ? 'Perangkat ini bisa dipakai. Tampilannya kami sederhanakan supaya lancar.' : 'Perangkat ini mendukung grafis 3D yang dibutuhkan.'} Kualitas sekarang: <b>{QUALITY[quality].label}</b>.</p>
        <SpecTable />
        <p className="note">Angka RAM dan tipe HP masih perkiraan. Perangkat di bawah itu tetap boleh mencoba.</p>
        <Tips />
        <div className="menu-list">
          <a className="btn primary big" href={`https://wa.me/?text=${encodeURIComponent(specText())}`} target="_blank" rel="noreferrer">Bagikan lewat WhatsApp</a>
          <button className="btn" onClick={copy}>Salin teksnya</button>
        </div>
        {done && <p className="lead" role="status">{done}</p>}
      </div>
    </div>
  )
}

/** pesan sekali tampil di menu untuk HP pas-pasan; tidak menghalangi bermain */
export function DeviceNote() {
  const set = useGame((s) => s.set), seen = useGame((s) => s.specSeen)
  const [tier] = useState(() => deviceTier(readDevice()))
  if (seen || tier !== 'pas') return null
  return (
    <div className="device-note" role="status">
      <p>HP Anda bisa dipakai. Tampilannya kami sederhanakan supaya lancar.</p>
      <div><button className="mini-btn" onClick={() => set({ specOpen: true })}>Lihat spesifikasi</button><button className="mini-btn" onClick={() => set({ specSeen: true })}>Mengerti</button></div>
    </div>
  )
}

/** peramban tanpa WebGL 2: dunia 3D tidak bisa digambar, jadi dijelaskan apa yang bisa dilakukan */
export function Unsupported() {
  return (
    <main className="game">
      <div className="overlay">
        <div className="panel menu" data-perangkat="tidak">
          <img className="brand-logo" src="/assets/brand/kloterin.svg" alt="kloterin" width={632} height={150} />
          <h1>Belum bisa dibuka di sini</h1>
          <p className="lead">Browser ini belum bisa menampilkan dunia 3D. Data latihan Anda di perangkat ini tidak hilang.</p>
          <h3 className="spec-tips">Yang bisa dicoba</h3>
          <ol className="help">
            <li>Perbarui Chrome di Play Store, atau perbarui iOS untuk Safari.</li>
            <li>Kalau halaman ini dibuka dari dalam WhatsApp, Instagram, atau Facebook, buka alamatnya langsung di Chrome atau Safari: <b>{SPEC_URL.replace('https://', '')}</b></li>
            <li>Mulai ulang HP, lalu coba lagi.</li>
            <li>Kalau tetap belum bisa, pakai HP atau laptop lain.</li>
          </ol>
          <div className="menu-list"><button className="btn primary big" onClick={() => window.location.reload()}>Coba lagi</button></div>
          <details className="fold"><summary><span>Spesifikasi perangkat</span></summary><SpecTable /></details>
        </div>
      </div>
    </main>
  )
}

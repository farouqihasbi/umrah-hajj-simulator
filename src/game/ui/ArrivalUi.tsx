'use client'
import { useMemo, useState } from 'react'
import { claim, makeBelt } from '../logic/arrival'
import { useGame } from '../state/store'

/** layar ambil koper: cocokkan nomor label bagasi dengan koper di sabuk */
export function BaggageScreen() {
  const tag = useGame((s) => s.tag)
  const set = useGame((s) => s.set)
  const belt = useMemo(() => makeBelt(tag), [tag])
  const [wrong, setWrong] = useState<number | null>(null)
  const pick = (id: number) => {
    if (claim(belt, id, tag) === 'ok') set({ luggage: true, claimOpen: false })
    else setWrong(id)
  }
  return (
    <div className="overlay">
      <div className="panel">
        <p className="eyebrow">Sabuk bagasi</p>
        <h2>Ambil koper Anda</h2>
        <p className="lead">Nomor label bagasi Anda: <b>{tag}</b>. Pilih koper dengan nomor yang sama.</p>
        <div className="menu-list">
          {belt.map((b) => (
            <button key={b.id} className="btn" onClick={() => pick(b.id)} aria-label={`Koper berlabel ${b.tag}`}>
              <i className="swatch" style={{ background: b.color }} />Koper · label {b.tag}{wrong === b.id ? ' — bukan milik Anda' : ''}
            </button>
          ))}
          <button className="btn" onClick={() => set({ claimOpen: false })}>Tutup</button>
        </div>
        {wrong !== null && <p className="note">Nomor label tidak cocok. Koper yang mirip sering tertukar; periksa angkanya satu per satu.</p>}
      </div>
    </div>
  )
}

/** layar akhir misi kedatangan */
export function ArrivalSummary() {
  const mode = useGame((s) => s.mode)
  const newGame = useGame((s) => s.newGame)
  const toMenu = useGame((s) => s.toMenu)
  const jed = mode === 'tibaJed'
  return (
    <div className="overlay">
      <div className="panel">
        <p className="eyebrow">Misi selesai</p>
        <h2>Tiba di hotel {jed ? 'Makkah' : 'Madinah'}</h2>
        <p className="lead">Anda sudah melewati imigrasi, mengambil koper, bertemu pembimbing, naik bus rombongan, check-in, dan meletakkan koper di kamar.</p>
        <div className="menu-list">
          {jed
            ? <><button className="btn primary" onClick={() => newGame('umrah')}>Mulai umrah di Masjidil Haram</button><button className="btn" onClick={() => newGame('makkahFree')}>Jelajah Makkah, mal dan hotel</button></>
            : <><button className="btn primary" onClick={() => newGame('nabawi')}>Mulai dari Masjid Nabawi</button><button className="btn" onClick={() => newGame('madinahFree')}>Jelajah Madinah</button></>}
          <button className="btn" onClick={() => newGame(mode)}>Ulangi kedatangan</button>
          <button className="btn" onClick={toMenu}>Menu utama</button>
        </div>
        <p className="note">Prosedur bandara di simulasi ini disederhanakan dan bisa berbeda dari keadaan sebenarnya.</p>
      </div>
    </div>
  )
}

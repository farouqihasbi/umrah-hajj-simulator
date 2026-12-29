'use client'
import { useState } from 'react'
import { soalDi, TITIK_KUIS, type TitikKuis } from '../logic/kuisLokasi'
import { MISI, NAMA_MAKS, pesanSkor } from '../logic/misi'
import { BONUS_KUIS } from '../logic/score'
import { REVIEW_LABEL } from '../data/kb'
import { useGame } from '../state/store'

/** bagikan skor lewat menu berbagi HP; bila tidak tersedia, disalin */
export function bagikan(skor: number, bintang: number) {
  const text = pesanSkor(useGame.getState().pemain, skor, bintang), url = location.origin
  if (navigator.share) void navigator.share({ text, url }).catch(() => {})
  else void navigator.clipboard?.writeText(`${text} ${url}`)
}

export function KuisLokasi({ titik }: { titik: TitikKuis }) {
  const set = useGame((s) => s.set), run = useGame((s) => s.run), q = soalDi(titik)
  const [pilih, setPilih] = useState<string | null>(null)
  const benar = pilih === q.correct
  return (
    <div className="overlay on-top">
      <div className="panel learn" role="alertdialog" aria-label="Kuis lokasi" data-kuis={titik}>
        <p className="eyebrow">Kuis · {TITIK_KUIS[titik]}</p>
        <h2>{q.q}</h2>
        <div className="menu-list">
          {q.options.map((o) => <button key={o.id} className={pilih && o.id === q.correct ? 'btn primary' : 'btn'} disabled={!!pilih} onClick={() => setPilih(o.id)}>{o.text}</button>)}
        </div>
        {pilih && (
          <>
            <p className="lead">{benar ? `Benar, +${BONUS_KUIS}.` : 'Belum tepat.'} {q.explain}</p>
            <button className="btn primary big" onClick={() => set({ run: { ...run, kuis: { ...run.kuis, [titik]: benar } } })}>Lanjut</button>
          </>
        )}
        <p className="source">{REVIEW_LABEL.BELUM_DITINJAU}</p>
      </div>
    </div>
  )
}

export function MisiPapan({ onBack }: { onBack: () => void }) {
  const badges = useGame((s) => s.badges), papan = useGame((s) => s.papan), pemain = useGame((s) => s.pemain), set = useGame((s) => s.set)
  return (
    <div className="overlay">
      <div className="panel learn" role="dialog" aria-label="Misi dan rombongan">
        <h2>Main bareng rombongan</h2>
        <p className="lead">Bergantian di satu HP: isi nama, mainkan Mode Game, lalu serahkan ke jamaah berikutnya. Yang main di HP lain bisa membagikan skornya lewat WhatsApp.</p>
        <label className="row"><span>Nama pemain</span><input type="text" value={pemain} maxLength={NAMA_MAKS} placeholder="Jamaah" onChange={(e) => set({ pemain: e.target.value })} /></label>
        <h3>Papan skor di HP ini</h3>
        {papan.length === 0 ? <p>Belum ada skor.</p> : <ol>{papan.map((p) => <li key={p.nama}><b>{p.nama}</b> · {p.skor} {'★'.repeat(p.bintang)}</li>)}</ol>}
        {papan.length > 0 && <button className="btn" onClick={() => set({ papan: [] })}>Kosongkan papan</button>}
        <h3>Misi ({MISI.filter((m) => badges.includes(m.id)).length}/{MISI.length})</h3>
        <ul className="plain">{MISI.map((m) => <li key={m.id} data-misi={m.id}>{badges.includes(m.id) ? '🏅' : '🔒'} <b>{m.nama}</b>: {m.cara}</li>)}</ul>
        <button className="btn primary" onClick={onBack}>Kembali</button>
      </div>
    </div>
  )
}

'use client'
import { DUAS } from '../data/duas'
import { KEDUDUKAN_LABEL, KESALAHAN_BY_ID } from '../data/kesalahan'
import { LANGKAH, type Langkah } from '../data/langkah'
import { PANDUAN } from '../data/panduan'
import { LANGKAH_IDS, bisaPindah, langkahKini } from '../logic/langkah'
import { useGame } from '../state/store'
import { DuaSource, ReviewTag } from './Review'

/** bilah kemajuan enam langkah di kartu Pembimbing; mengetuknya membuka panel "Langkah umrah" */
export function LangkahBar() {
  const kini = useGame((s) => langkahKini(s.mode, s.phase)), set = useGame((s) => s.set)
  if (!kini) return null
  const at = LANGKAH_IDS.indexOf(kini)
  return (
    <button className="langkah-bar" data-langkah={kini} onClick={() => set({ stepsOpen: true })}>
      <span className="segs" aria-hidden="true">{LANGKAH_IDS.map((id, i) => <i key={id} className={i < at ? 'done' : i === at ? 'cur' : ''} />)}</span>
      <span>Langkah {at + 1} dari {LANGKAH_IDS.length} · Bacaan dan alasannya ›</span>
    </button>
  )
}

function Isi({ l }: { l: Langkah }) {
  const tab = useGame((s) => (s.gender === 'wanita' ? 'wanita' : 'pria'))
  return (
    <>
      <p><span className={`rank ${l.kedudukan.jenis}`}>{l.kedudukan.jenis}</span></p>
      {l.duas.length > 0 && <h3>Yang dibaca</h3>}
      {l.duas.map((id) => DUAS[id]).map((d) => (
        <article key={d.id} className="entry">
          <span className="label">{d.title}{d.specific ? '' : ' · umum'}</span>
          <div className="arabic" dir="rtl" lang="ar">{d.arabic}</div>
          <div className="latin">{d.latin}</div>
          <div className="meaning">{d.meaning}</div>
          <DuaSource d={d} />
        </article>
      ))}
      {l.panduan.length > 0 && <h3>Untuk jamaah {tab}</h3>}
      {PANDUAN.filter((r) => l.panduan.includes(r.id)).map((r) => <article key={r.id} className="entry"><span className="label">{r.tahap}</span><p>{r[tab]}</p><div className="source">Sumber: {r.sumber} · <ReviewTag of={r} /></div></article>)}
      {l.alasan.length > 0 && <h3>Yang perlu dijaga, dan alasannya</h3>}
      {l.alasan.map((id) => KESALAHAN_BY_ID[id]).map((k) => (
        <article key={k.id} className="entry">
          <span className="label">Jangan sampai: {k.judul}</span>
          <p><b>{KEDUDUKAN_LABEL[k.kedudukan]}.</b> {k.akibat}</p>
          <details className="fold"><summary><span>Dalil</span></summary><div>
            <div className="arabic" dir="rtl" lang="ar">{k.dalil.arab}</div><div className="latin">{k.dalil.latin}</div><div className="meaning">{k.dalil.arti}</div><div className="source">Sumber: {k.dalil.sumber}</div>
          </div></details>
          {k.pendapat && <p>{k.pendapat}</p>}
          <div className="source"><ReviewTag of={k} /></div>
        </article>
      ))}
    </>
  )
}

/** panel enam langkah umrah: bacaan, perbedaan pria/wanita, alasan berikut dalil, dan (Mode Belajar) tombol langsung ke tahap itu */
export function LangkahScreen() {
  const mode = useGame((s) => s.mode), learn = useGame((s) => s.run.learn), kini = useGame((s) => langkahKini(s.mode, s.phase))
  const set = useGame((s) => s.set), pindah = useGame((s) => s.pindahTahap)
  const at = kini ? LANGKAH_IDS.indexOf(kini) : -1
  return (
    <div className="overlay book-overlay on-top guide">
      <div className="panel book learn" role="dialog" aria-label="Langkah umrah" data-screen="langkah">
        <div className="book-head"><h2>Langkah umrah</h2><button className="btn primary" onClick={() => set({ stepsOpen: false })}>Tutup</button></div>
        {LANGKAH.map((l, i) => (
          <details key={l.id} className={`fold langkah${i === at ? ' cur' : ''}`} data-id={l.id} open={i === at}>
            <summary><span><b className="no">{i + 1}</b> {l.judul}{i === at && <small>Anda di sini</small>}</span></summary>
            <div>
              {bisaPindah(mode, learn, l.id) && <button className="btn" data-pindah={l.id} onClick={() => pindah(l.id)}>{i === at ? 'Ulangi langkah ini dari awal' : 'Langsung ke langkah ini'}</button>}
              <Isi l={l} />
            </div>
          </details>
        ))}
        {mode === 'umrah' && learn === 'belajar' && <p className="note">Melompati langkah hanya untuk belajar. Bila tawaf atau sa&apos;i belum lengkap, latihan ini tidak dicatat selesai dan sertifikat tidak terbit.</p>}
      </div>
    </div>
  )
}

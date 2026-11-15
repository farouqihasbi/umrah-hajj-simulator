'use client'
import { IHRAM_LABEL } from '../logic/ihram'
import { CHAPTERS, ZIARAH_CHAPTER, chapterById, chapterStatus, nextChapter, type ChapterStatus } from '../logic/journey'
import { useGame } from '../state/store'

const STATUS: Record<ChapterStatus, string> = { LOCKED: 'terkunci', AVAILABLE: 'terbuka', ACTIVE: 'sedang dimainkan', COMPLETED: 'selesai' }

/** daftar bab perjalanan umrah: status tiap bab, tombol mulai, dan status ihram yang terbawa */
export function JourneyScreen() {
  const journey = useGame((s) => s.journey), ihram = useGame((s) => s.ihram)
  const start = useGame((s) => s.startChapter), reset = useGame((s) => s.resetJourney), set = useGame((s) => s.set)
  const next = nextChapter(journey)
  return (
    <div className="overlay book-overlay">
      <div className="panel book journey" role="dialog" aria-label="Perjalanan umrah lengkap">
        <div className="book-head"><h2>Perjalanan umrah lengkap</h2><button className="btn primary" onClick={() => set({ journeyOpen: false })}>Tutup</button></div>
        <p className="lead">Delapan bab dari tiba di Madinah sampai tahallul di Makkah. Bab berikutnya terbuka setelah semua bab sebelumnya selesai. Barang bawaan dan status ihram terbawa dari bab ke bab.</p>
        <div className="card"><span className="label">Progres</span><b>{journey.done.length} dari {CHAPTERS.length} bab selesai</b>
          {journey.done.length > 0 && <div className="source">Status ihram terakhir: {IHRAM_LABEL[ihram]}</div>}</div>
        <div className="chapters">
          {CHAPTERS.map((c, i) => {
            const st = chapterStatus(journey, c.id)
            return (
              <button key={c.id} className={`btn chapter ${st.toLowerCase()}${next?.id === c.id ? ' primary' : ''}`} disabled={st === 'LOCKED'} data-status={st} onClick={() => start(c.id)}>
                <span className="no">{st === 'COMPLETED' ? '✓' : i + 1}</span>
                <span><b>{c.title}</b><small>{c.summary}</small><small className="st">{STATUS[st]}{st === 'COMPLETED' ? ' · bisa diulang' : ''}{c.id === ZIARAH_CHAPTER && journey.qubaDone && st !== 'COMPLETED' ? ' · Quba sudah dikunjungi di simpanan lama, bab ini mulai dari Qiblatain' : ''}</small></span>
              </button>
            )
          })}
        </div>
        <div className="menu-list">
          <button className="btn" onClick={() => set({ journalOpen: true })}>Jurnal perjalanan: 13 bab cerita, materi dan catatan</button>
          {journey.done.length > 0 && <button className="btn" onClick={reset}>Mulai ulang perjalanan dari bab 1</button>}
        </div>
        <p className="note">Progres bab adalah catatan belajar, bukan nilai ibadah. Perjalanan antarkota disimulasikan di dalam bus dan dipersingkat. Materi manasik di tiap bab belum ditinjau pembimbing manasik.</p>
      </div>
    </div>
  )
}

/** layar akhir satu bab saat bermain dalam perjalanan berbab: ringkasan, status ihram, dan tombol ke bab berikutnya */
export function ChapterDone() {
  const journey = useGame((s) => s.journey), ihram = useGame((s) => s.ihram)
  const start = useGame((s) => s.startChapter), toMenu = useGame((s) => s.toMenu), set = useGame((s) => s.set)
  const cur = chapterById(journey.current), next = nextChapter(journey), no = CHAPTERS.findIndex((c) => c.id === journey.current) + 1
  return (
    <div className="overlay">
      <div className="panel" data-chapter={journey.current ?? ''}>
        <p className="eyebrow">Bab {no} dari {CHAPTERS.length} selesai</p>
        <h2>{cur?.title}</h2>
        <p className="lead">{cur?.summary}</p>
        <div className="card"><span className="label">Status ihram</span><b>{IHRAM_LABEL[ihram]}</b><div className="source">Terbawa ke bab berikutnya; tidak berubah karena pindah tempat.</div></div>
        <div className="menu-list">
          {next && <button className="btn primary" onClick={() => start(next.id)}>Lanjut ke bab {CHAPTERS.indexOf(next) + 1}: {next.title}</button>}
          {cur && <button className="btn" onClick={() => start(cur.id)}>Ulangi bab ini</button>}
          <button className="btn" onClick={() => { toMenu(); set({ journeyOpen: true }) }}>Daftar bab</button>
          <button className="btn" onClick={() => set({ journalOpen: true })}>Jurnal perjalanan</button>
          <button className="btn" onClick={toMenu}>Menu utama</button>
        </div>
      </div>
    </div>
  )
}

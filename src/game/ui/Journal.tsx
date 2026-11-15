'use client'
import { NOTES_MAX, STORY_STATUS_LABEL, clampNotes, hudChapter, journalAsked, journalRows, journalSummary, journalTopics } from '../logic/journal'
import type { StoryInput } from '../logic/story'
import { useGame } from '../state/store'

/** keadaan permainan yang dibaca peta cerita; semuanya sudah ada di store */
export function useStoryInput(): StoryInput {
  const journey = useGame((s) => s.journey), mode = useGame((s) => s.mode), missionIndex = useGame((s) => s.mission.index), missionDone = useGame((s) => s.mission.done)
  const phase = useGame((s) => s.phase), ihram = useGame((s) => s.ihram)
  return { journey, mode, missionIndex, missionDone, phase, ihram }
}

/** penanda bab cerita di HUD (hanya di dalam perjalanan berbab); menekannya membuka jurnal */
export function StoryChip() {
  const ch = hudChapter(useStoryInput())
  const set = useGame((s) => s.set)
  if (!ch) return null
  return <button className="story-chip" data-story={ch.id} title="Buka jurnal perjalanan" onClick={() => set({ journalOpen: true })}>Bab {ch.no}/{ch.total} · {ch.title}</button>
}

/** jurnal perjalanan: 13 bab cerita, materi yang sudah dicapai, pertanyaan yang pernah diajukan, dan catatan pribadi */
export function JournalScreen() {
  const input = useStoryInput()
  const learned = useGame((s) => s.learned), asked = useGame((s) => s.asked), notes = useGame((s) => s.notes)
  const set = useGame((s) => s.set)
  const rows = journalRows(input), topics = journalTopics(input, learned), questions = journalAsked(asked), sum = journalSummary(input, learned, asked)
  const close = () => set({ journalOpen: false })
  return (
    <div className="overlay book-overlay journal-overlay">
      <div className="panel book journal" role="dialog" aria-label="Jurnal perjalanan" data-done={sum.done}>
        <div className="book-head"><h2>Jurnal perjalanan</h2><button className="btn primary" onClick={close}>Tutup</button></div>
        <p className="note">Jurnal ini catatan belajar, bukan nilai ibadah. Tidak ada skor, dan isinya tidak mengubah status ibadah di permainan.</p>

        <div className="card"><span className="label">Ringkasan</span>
          <b>{sum.done} dari {sum.total} bab cerita selesai</b>
          <div className="source">{sum.learned} dari {sum.topics} topik sudah lulus soal pemahaman · {sum.asked} pertanyaan pernah diajukan kepada pembimbing</div>
        </div>

        <section>
          <h3>Bab perjalanan</h3>
          <ol className="story-list">
            {rows.map((r) => (
              <li key={r.id} className={`story ${r.status.toLowerCase()}`} data-status={r.status} aria-current={r.status === 'ACTIVE' ? 'step' : undefined}>
                <span className="no">{r.status === 'COMPLETED' ? '✓' : r.no}</span>
                <div>
                  <b>{r.title}</b><small className="st">{STORY_STATUS_LABEL[r.status]} · {r.location}</small>
                  {r.status !== 'LOCKED' && <ul>{r.objectives.map((o) => <li key={o}>{o}</li>)}</ul>}
                  {r.status === 'COMPLETED' && <small>Selesai: {r.completion}</small>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h3>Materi yang sudah dicapai</h3>
          {topics.length === 0 && <p className="note">Belum ada. Materi muncul di sini begitu bab yang memuatnya dijalani.</p>}
          {topics.length > 0 && <p className="note">Saat ini soal pemahaman baru ada untuk topik tahallul (di akhir sa&apos;i). Soal untuk topik lain menyusul di mode latihan manasik.</p>}
          {topics.map((t) => (
            <article key={t.id} className="entry" data-topic={t.id}>
              <span className="label">{t.topic} · {t.learned ? 'soal pemahaman lulus' : 'soal pemahaman belum dikerjakan'}</span>
              <div className="meaning">{t.summary}</div>
              <div className="source">Materi permainan · {t.review}{t.official ? '' : ' · bukan rujukan resmi'}</div>
            </article>
          ))}
        </section>

        <section>
          <h3>Pertanyaan yang pernah diajukan</h3>
          {questions.length === 0 && <p className="note">Belum ada. Buka &quot;Tanya pembimbing&quot; (tombol 💬 atau T) saat bermain.</p>}
          {questions.length > 0 && <ul className="asked-list">{questions.map((x) => <li key={x.id}><b>{x.guide}</b> {x.q}</li>)}</ul>}
          {questions.length > 0 && <p className="note">Yang dicatat hanya pertanyaan pilihan yang tertulis di permainan. Pertanyaan yang Anda ketik sendiri tidak disimpan.</p>}
        </section>

        <section>
          <h3><label htmlFor="journal-notes">Catatan saya</label></h3>
          <textarea id="journal-notes" className="notes" rows={6} maxLength={NOTES_MAX} value={notes} placeholder="Hal yang ingin diingat atau ditanyakan kepada pembimbing manasik…"
            onChange={(e) => set({ notes: clampNotes(e.target.value) })} onKeyDown={(e) => { if (e.key === 'Escape') close() }} />
          <div className="source">{notes.length} / {NOTES_MAX} karakter · tersimpan otomatis di perangkat ini saja</div>
          {notes.length > 0 && <button className="btn" onClick={() => set({ notes: '' })}>Hapus catatan</button>}
        </section>
      </div>
    </div>
  )
}

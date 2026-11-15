'use client'
import { useEffect, useReducer, useState } from 'react'
import { DUAS } from '../data/duas'
import { KB_BY_ID, sourceLine } from '../data/kb'
import { TOPIC_PLAY, newPractice, practiceNext, practiceRows, practiceSummary, topicQuiz, type PracticeEvent, type PracticeState } from '../logic/practice'
import { withLearned, type Gender } from '../logic/tahallul'
import { useGame, type Mode } from '../state/store'
import { say, stopSpeaking } from './voice'

/** alat uji: ?latihan=<id topik> membuka topik itu; &lstage=soal langsung ke soal pertama */
const urlTopic = (): string | null => {
  const t = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('latihan') : null
  return t && t in KB_BY_ID ? t : null
}

/** mode latihan manasik: daftar topik, lalu untuk tiap topik baca materi → soal pemahaman → lulus */
export function PracticeScreen() {
  const g: Gender = useGame((s) => (s.gender === 'wanita' ? 'wanita' : 'pria'))
  const learned = useGame((s) => s.learned), set = useGame((s) => s.set)
  const [topic, setTopic] = useState<string | null>(urlTopic)
  const sum = practiceSummary(learned)
  if (topic) return <TopicPractice key={topic} topic={topic} g={g} back={() => setTopic(null)} />
  return (
    <div className="overlay book-overlay">
      <div className="panel book practice" role="dialog" aria-label="Latihan manasik" data-done={sum.done}>
        <div className="book-head"><h2>Latihan manasik</h2><button className="btn primary" onClick={() => set({ practiceOpen: false })}>Tutup</button></div>
        <p className="lead">Pilih topik, baca materinya, lalu jawab soal pemahaman. Setelah itu Anda bisa mempraktikkannya di dunia 3D.</p>
        <div className="card"><span className="label">Catatan belajar</span><b>{sum.done} dari {sum.total} topik sudah lulus soal pemahaman</b>
          <div className="source">Ini bukan ujian dan bukan nilai ibadah. Soal boleh diulang kapan saja.</div></div>
        <div className="chapters">
          {practiceRows(learned, g).map((r, i) => (
            <button key={r.id} className={`btn chapter${r.learned ? ' completed' : ''}`} data-topic={r.id} data-learned={r.learned ? 1 : 0} onClick={() => setTopic(r.id)}>
              <span className="no">{r.learned ? '✓' : i + 1}</span>
              <span><b>{r.topic}</b><small>{r.context}</small><small className="st">{r.questions} soal · {r.learned ? 'lulus' : 'belum dikerjakan'}</small></span>
            </button>
          ))}
        </div>
        <p className="note">Semua materi di sini belum ditinjau pembimbing manasik dan bukan rujukan resmi. Rincian fikih dan keadaan pribadi tanyakan kepada pembimbing manasik Anda.</p>
      </div>
    </div>
  )
}

function TopicPractice({ topic, g, back }: { topic: string; g: Gender; back: () => void }) {
  const voice = useGame((s) => s.voice), set = useGame((s) => s.set), newGame = useGame((s) => s.newGame)
  const [s, send] = useReducer((st: PracticeState, e: PracticeEvent) => practiceNext(st, e, g), null, () => {
    const st = newPractice(topic)
    return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('lstage') === 'soal' ? practiceNext(st, { type: 'lanjut' }, g) : st
  })
  const t = KB_BY_ID[topic], quiz = topicQuiz(topic, g), q = quiz[s.quiz], play = TOPIC_PLAY[topic]
  const duas = t.duas.map((id) => DUAS[id]).filter(Boolean)

  useEffect(() => {
    if (s.stage !== 'lulus') return
    const cur = useGame.getState().learned, next = withLearned(cur, topic)
    if (next !== cur) set({ learned: next })
  }, [s.stage, topic, set])
  useEffect(() => {
    if (!voice) return
    say('Mutawwif', s.stage === 'baca' ? t.summary : s.stage === 'soal' ? (s.right ? q.explain : q.q) : `Topik ${t.topic} selesai.`, { caption: false })
    return stopSpeaking
  }, [voice, s.stage, s.quiz, s.right, t, q])

  return (
    <div className="overlay book-overlay">
      <div className="panel book practice tahallul" role="dialog" aria-label={`Latihan: ${t.topic}`} data-topic={topic} data-stage={s.stage} data-quiz={s.quiz}>
        <div className="book-head"><h2>{t.topic}</h2><button className="btn primary" onClick={back}>Daftar topik</button></div>
        <ol className="stepper">
          {(['baca', 'soal', 'lulus'] as const).map((st, i) => { const at = ['baca', 'soal', 'lulus'].indexOf(s.stage); return <li key={st} className={i < at || s.stage === 'lulus' ? 'done' : i === at ? 'cur' : 'next'}>{st === 'baca' ? 'Pelajari' : st === 'soal' ? 'Pahami' : 'Lulus'}</li> })}
        </ol>

        {s.stage === 'baca' && (
          <>
            <p className="source">{t.context}</p>
            <p className="lead">{t.summary}</p>
            <ul className="help">{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
            {duas.length > 0 && <p className="note">Bacaan terkait di buku doa: {duas.map((d) => d.title).join(' · ')}.</p>}
            <div className="menu-list">
              <button className="btn primary" onClick={() => send({ type: 'lanjut' })}>Sudah saya baca · lanjut ke {quiz.length} soal pemahaman</button>
              {duas.length > 0 && <button className="btn" onClick={() => set({ bookOpen: true })}>Buka buku doa</button>}
            </div>
          </>
        )}

        {s.stage === 'soal' && (
          <>
            <p className="eyebrow quiz-no">Soal {s.quiz + 1} dari {quiz.length}</p>
            <p className="lead quiz-q">{q.q}</p>
            <div className="menu-list" role="group" aria-label="Pilihan jawaban">
              {q.options.map((op) => {
                const picked = s.picked === op.id
                return <button key={op.id} className={`btn option${picked ? (s.right ? ' right' : ' wrong') : ''}`} aria-pressed={picked} disabled={s.right && !picked} onClick={() => send({ type: 'jawab', option: op.id })}>{op.text}</button>
              })}
            </div>
            <div className="card quiz-result" aria-live="polite">
              {s.picked === null && <span className="source">Pilih satu jawaban. Ini bukan ujian: jawaban yang belum tepat boleh diulang.</span>}
              {s.picked !== null && !s.right && <><span className="label">Belum tepat</span><div className="meaning">{q.explain}</div><div className="source">Silakan pilih lagi.</div></>}
              {s.right && <><span className="label">Tepat</span><div className="meaning">{q.explain}</div></>}
            </div>
            {s.right && <div className="menu-list"><button className="btn primary" onClick={() => send({ type: 'lanjut' })}>{s.quiz + 1 < quiz.length ? 'Soal berikutnya' : 'Selesai'}</button></div>}
          </>
        )}

        {s.stage === 'lulus' && (
          <>
            <p className="lead">Semua soal topik ini sudah Anda jawab dengan tepat. Topik ini tercatat di jurnal sebagai sudah dipahami.</p>
            <div className="menu-list">
              <button className="btn primary" onClick={() => { set({ practiceOpen: false }); newGame(play.mode as Mode) }}>Praktik di dunia 3D: {play.label}</button>
              <button className="btn" onClick={back}>Topik lain</button>
              <button className="btn" onClick={() => send({ type: 'ulang' })}>Ulangi topik ini</button>
            </div>
          </>
        )}

        <p className="note">Latihan ini catatan belajar, bukan nilai ibadah. Rincian fikih dan keadaan pribadi tanyakan kepada pembimbing manasik Anda.</p>
        <p className="source">{sourceLine(t)}</p>
      </div>
    </div>
  )
}

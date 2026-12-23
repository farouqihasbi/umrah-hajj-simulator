'use client'
import { useEffect, useReducer } from 'react'
import { KB_BY_ID, sourceLine } from '../data/kb'
import { STAGE_LABEL, TAHALLUL_STAGES, TAHALLUL_TEXT, TAHALLUL_TOPIC, autoTahallul, methodsFor, newTahallul, newTrail, quizFor, tahallulNext, trailStep, withLearned, type Gender, type TahallulEvent, type TahallulStage, type TahallulState } from '../logic/tahallul'
import { useGame } from '../state/store'
import { say, stopSpeaking } from './voice'
import { AUTOPILOT } from '../render/Player'

/** jejak latihan yang ditempuh lewat layar ini (uji main otomatis membacanya di baris #autotest) */
export const tahallulTrail = { current: newTrail() }

/** alat uji: ?tstage=soal|praktik membuka latihan di tahap itu (tanpa mengubah aturan selesai) */
function initial(learned: boolean, g: Gender): TahallulState {
  const want = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tstage') : null
  let s = newTahallul(learned)
  if (want === 'soal' && s.stage === 'belajar') s = tahallulNext(s, { type: 'lanjut' }, g)
  if (want === 'praktik' && s.stage === 'belajar') {
    s = tahallulNext(s, { type: 'lanjut' }, g)
    for (const q of quizFor(g)) { s = tahallulNext(s, { type: 'jawab', option: q.correct }, g); s = tahallulNext(s, { type: 'lanjut' }, g) }
  }
  return s
}

/** keadaan yang sudah dicatat di jejak (reducer React bisa dipanggil dua kali untuk peristiwa yang sama) */
const seenStep = new WeakSet<TahallulState>()

/** latihan tahallul di Marwah: pelajari, jawab soal pemahaman, pilih cara, lalu lakukan langkah tahallul (simulasi) */
export function TahallulScreen() {
  const g: Gender = useGame((s) => (s.gender === 'wanita' ? 'wanita' : 'pria'))
  const voice = useGame((s) => s.voice), saiDone = useGame((s) => s.sai.done)
  const doTahallul = useGame((s) => s.doTahallul), set = useGame((s) => s.set)
  const [s, send] = useReducer((st: TahallulState, e: TahallulEvent) => { const n = tahallulNext(st, e, g); if (n !== st && !seenStep.has(n)) { seenStep.add(n); tahallulTrail.current = trailStep(tahallulTrail.current, st, n) } return n }, null, () => initial(useGame.getState().learned.includes(TAHALLUL_TOPIC), g))
  const topic = KB_BY_ID[TAHALLUL_TOPIC]
  const quiz = quizFor(g), q = quiz[s.quiz], methods = methodsFor(g)
  const at = TAHALLUL_STAGES.indexOf(s.stage)

  // soal lulus → topik tercatat dipahami (catatan belajar)
  useEffect(() => {
    if (!s.passed) return
    const cur = useGame.getState().learned, next = withLearned(cur, TAHALLUL_TOPIC)
    if (next !== cur) set({ learned: next })
  }, [s.passed, set])
  // layar baru = jejak baru
  useEffect(() => { tahallulTrail.current = newTrail() }, [])
  // uji main otomatis: tekan langkah demi langkah seperti pemain (tiap soal keliru sekali dulu), bukan langsung ke akhir
  useEffect(() => {
    if (!AUTOPILOT) return
    const e = autoTahallul(s, g)
    if (!e) return
    const id = setTimeout(() => send(e), 250)
    return () => clearTimeout(id)
  }, [s, g])
  // status ihram hanya diubah di sini, setelah langkah tahallul benar-benar dilakukan di latihan
  useEffect(() => { if (s.done) doTahallul() }, [s.done, doTahallul])
  useEffect(() => {
    if (!voice) return
    const line = s.stage === 'belajar' ? `${TAHALLUL_TEXT.apa} ${g === 'pria' ? TAHALLUL_TEXT.pria : TAHALLUL_TEXT.wanita}` : s.stage === 'soal' ? (s.right ? q.explain : q.q) : 'Pilih cara tahallul, lalu lakukan.'
    say('Mutawwif', line, { caption: false })
    return stopSpeaking
  }, [voice, s.stage, s.quiz, s.right, g, q])

  const step = (st: TahallulStage, i: number) => <li key={st} className={i < at ? 'done' : i === at ? 'cur' : 'next'} aria-current={i === at ? 'step' : undefined}>{STAGE_LABEL[st]}</li>
  return (
    <div className="overlay">
      <div className="panel tahallul" role="dialog" aria-label="Latihan tahallul" data-stage={s.stage} data-quiz={s.quiz} data-right={s.right ? 1 : 0}>
        <p className="eyebrow">{saiDone ? "Sa'i selesai di Marwah" : "Belajar tahallul (sa'i dilompati)"}</p>
        <h2>Tahallul</h2>
        <ol className="stepper">{TAHALLUL_STAGES.map(step)}</ol>

        {s.stage === 'belajar' && (
          <>
            <p className="lead">{saiDone ? 'Tujuh lintasan sudah lengkap. ' : ''}{TAHALLUL_TEXT.apa}</p>
            <ul className="help">
              <li className={g === 'pria' ? 'mine' : ''}>{TAHALLUL_TEXT.pria}</li>
              <li className={g === 'wanita' ? 'mine' : ''}>{TAHALLUL_TEXT.wanita}</li>
              <li>{TAHALLUL_TEXT.pakaian}</li>
            </ul>
            <div className="menu-list">
              <button className="btn primary" onClick={() => send({ type: 'lanjut' })}>Sudah saya baca · lanjut ke soal pemahaman</button>
            </div>
          </>
        )}

        {s.stage === 'soal' && (
          <>
            <p className="eyebrow quiz-no">Soal {s.quiz + 1} dari {quiz.length}</p>
            <p className="lead quiz-q">{q.q}</p>
            <div className="menu-list" role="group" aria-label="Pilihan jawaban">
              {q.options.map((o) => {
                const picked = s.picked === o.id
                return <button key={o.id} className={`btn option${picked ? (s.right ? ' right' : ' wrong') : ''}`} aria-pressed={picked} disabled={s.right && !picked} onClick={() => send({ type: 'jawab', option: o.id })}>{o.text}</button>
              })}
            </div>
            <div className="card quiz-result" aria-live="polite">
              {s.picked === null && <span className="source">Pilih satu jawaban. Ini bukan ujian: jawaban yang belum tepat boleh diulang.</span>}
              {s.picked !== null && !s.right && <><span className="label">Belum tepat</span><div className="meaning">{q.explain}</div><div className="source">Silakan pilih lagi.</div></>}
              {s.right && <><span className="label">Tepat</span><div className="meaning">{q.explain}</div></>}
            </div>
            {s.right && <div className="menu-list"><button className="btn primary" onClick={() => send({ type: 'lanjut' })}>{s.quiz + 1 < quiz.length ? 'Soal berikutnya' : 'Lanjut ke langkah tahallul'}</button></div>}
          </>
        )}

        {s.stage === 'praktik' && (
          <>
            <p className="lead">{methods.length > 1 ? 'Pilih cara tahallul, lalu lakukan.' : 'Pilih cara tahallul untuk perempuan, lalu lakukan.'}</p>
            <div className="menu-list" role="group" aria-label="Cara tahallul">
              {methods.map((m) => <button key={m.id} className={`btn option${s.method === m.id ? ' right' : ''}`} aria-pressed={s.method === m.id} onClick={() => send({ type: 'pilih', method: m.id })}>{m.label}<small>{m.detail}</small></button>)}
            </div>
            <div className="menu-list">
              <button className="btn primary" disabled={!s.method} onClick={() => send({ type: 'lakukan' })}>✂️ Lakukan tahallul (simulasi)</button>
              {s.skipped && <button className="btn" onClick={() => send({ type: 'ulang' })}>Baca lagi penjelasan dan soalnya</button>}
            </div>
            <p className="note">Setelah langkah ini status ihram di permainan menjadi selesai tahallul dan larangan ihram berakhir.</p>
          </>
        )}

        <p className="note">Ini simulasi untuk belajar urutan, bukan pengganti tahallul yang sesungguhnya. {TAHALLUL_TEXT.rincian}</p>
        <p className="source">{sourceLine(topic)}</p>
      </div>
    </div>
  )
}

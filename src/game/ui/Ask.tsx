'use client'
import { useState } from 'react'
import { KB_BY_ID, isOfficial } from '../data/kb'
import { stepsFor } from '../data/madinahMission'
import { HOTELS } from '../data/hotels'
import { GUIDE_NAME, askById, askFree, defaultGuide, opsFromSteps, recordAsked, stageOf, suggestions, type Answer, type Guide, type OpsContext } from '../logic/ask'
import { chapterById } from '../logic/journey'
import { PHASE_LABEL, useGame, type Phase } from '../state/store'
import { say, stopSpeaking } from './voice'

const GUIDES: Guide[] = ['mutawwif', 'tourleader']
const GUIDE_ROLE: Record<Guide, string> = { mutawwif: 'Penjelasan manasik', tourleader: 'Jadwal, titik kumpul, kendaraan' }
const QUESTION_MAX = 160

/** keadaan permainan yang boleh dibaca Tour Leader: semuanya teks yang sudah tampil di HUD atau layar jeda */
function useOpsContext(): OpsContext {
  const mode = useGame((s) => s.mode), phase = useGame((s) => s.phase), index = useGame((s) => s.mission.index), done = useGame((s) => s.mission.done)
  const female = useGame((s) => s.gender === 'wanita'), journey = useGame((s) => s.journey), hotel = useGame((s) => s.stay?.hotel)
  const chapter = journey.active ? chapterById(journey.current)?.title : undefined
  const hotelName = hotel ? Object.values(HOTELS).find((h) => h.id === hotel || h.name === hotel)?.name ?? hotel : undefined
  if (mode === 'umrah' || mode === 'sai') {
    const order: Phase[] = (Object.keys(PHASE_LABEL) as Phase[]).filter((p) => p !== 'done')
    const at = order.indexOf(phase)
    return { chapter, hotel: hotelName, objective: at >= 0 ? PHASE_LABEL[phase] : undefined, next: at >= 0 ? order.slice(at + 1).map((p) => PHASE_LABEL[p]) : [] }
  }
  return { chapter, hotel: hotelName, ...opsFromSteps(stepsFor(mode), index, done, female) }
}

/** panel tanya pembimbing: pertanyaan pilihan menurut tahap perjalanan, pertanyaan bebas, jawaban beserta asal dan status peninjauannya */
export function AskPanel() {
  const mode = useGame((s) => s.mode), phase = useGame((s) => s.phase), voice = useGame((s) => s.voice)
  const set = useGame((s) => s.set)
  const stage = stageOf(mode, phase)
  const ctx = useOpsContext()
  const [guide, setGuide] = useState<Guide>(() => defaultGuide(stage))
  const [asked, setAsked] = useState<{ q: string; a: Answer } | null>(() => {
    // alat uji: ?tanya=<id pertanyaan> membuka panel dengan jawaban pertanyaan itu; ?tanya=bebas&q=<teks> dengan pertanyaan bebas
    const url = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    const id = url?.get('tanya'), free = url?.get('q')
    if (!id || id === '1') return null
    if (id === 'bebas') return free ? { q: free, a: askFree('mutawwif', free, ctx) } : null
    const g: Guide = id.startsWith('tl-') ? 'tourleader' : 'mutawwif'
    return { q: suggestions(g, stage).find((x) => x.id === id)?.q ?? id, a: askById(g, id, ctx) }
  })
  const [text, setText] = useState('')
  const [all, setAll] = useState(false)

  const show = (q: string, a: Answer) => {
    setAsked({ q, a })
    setGuide(a.guide)
    const s = useGame.getState()
    const next = recordAsked(s.asked, a)
    if (next !== s.asked) set({ asked: next })
    // teksnya sudah tampil di panel, jadi tidak diulang sebagai subtitle
    if (voice) say(GUIDE_NAME[a.guide], a.text, { caption: false })
  }
  const close = () => { stopSpeaking(); set({ askOpen: false }) }
  const submit = () => { const q = text.trim(); if (!q) return; show(q, askFree(guide, q, ctx)); setText('') }
  const pick = (g: Guide) => { setGuide(g); setAsked(null) }

  const stageList = suggestions(guide, stage)
  const allList = guide === 'mutawwif' ? Object.values(KB_BY_ID).flatMap((t) => t.qa.map(({ id, q }) => ({ id, q }))).filter((x) => !stageList.some((y) => y.id === x.id)) : []
  const a = asked?.a
  const topic = a?.topicId ? KB_BY_ID[a.topicId] : null

  return (
    <div className="overlay book-overlay">
      <div className="panel book ask" role="dialog" aria-label="Tanya pembimbing" data-guide={guide} data-kind={a?.kind ?? ''}>
        <div className="book-head"><h2>Tanya pembimbing</h2><button className="btn primary" onClick={close}>Tutup</button></div>
        <div className="seg" role="group" aria-label="Pilih pembimbing">
          {GUIDES.map((g) => <button key={g} className={guide === g ? 'on' : ''} aria-pressed={guide === g} onClick={() => pick(g)}>{GUIDE_NAME[g]}<small>{GUIDE_ROLE[g]}</small></button>)}
        </div>

        <div className="card answer" aria-live="polite">
          {a ? (
            <>
              <span className="label">{GUIDE_NAME[a.guide]} · {asked?.q}</span>
              <p className="answer-text">{a.text}</p>
              {a.kind === 'kb' && !a.official && <p className="badge warn">Belum ditinjau pembimbing manasik · bukan rujukan resmi</p>}
              {a.kind === 'kb' && a.official && topic && isOfficial(topic) && <p className="badge ok">Sudah ditinjau oleh {topic.reviewer}</p>}
              {a.kind === 'limit' && <p className="badge">Simulator tidak menjawab pertanyaan ini</p>}
              <div className="source">{a.source}</div>
              {a.redirect && <button className="btn" onClick={() => show(asked!.q, askFree(a.redirect!, asked!.q, ctx))}>Tanyakan kepada {GUIDE_NAME[a.redirect]}</button>}
              {topic && topic.duas.length > 0 && <button className="btn" onClick={() => { stopSpeaking(); set({ askOpen: false, bookOpen: true }) }}>Buka buku doa</button>}
            </>
          ) : (
            <>
              <span className="label">{GUIDE_NAME[guide]}</span>
              <p className="answer-text">{guide === 'mutawwif' ? 'Silakan pilih pertanyaan tentang manasik, atau ketik pertanyaan Anda.' : 'Silakan pilih pertanyaan tentang jadwal, titik kumpul, hotel atau bus rombongan.'}</p>
            </>
          )}
        </div>

        <form className="ask-form" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <label htmlFor="ask-q" className="label">Pertanyaan Anda</label>
          <div className="ask-row">
            <input id="ask-q" type="text" value={text} maxLength={QUESTION_MAX} placeholder={guide === 'mutawwif' ? 'mis. apa itu tahallul' : 'mis. di mana titik kumpul'} autoComplete="off"
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') close() }} />
            <button className="btn primary" type="submit" disabled={!text.trim()}>Tanya</button>
          </div>
        </form>
        <div className="menu-list questions">
          {stageList.map((x) => <button key={x.id} className="btn" aria-pressed={a?.qaId === x.id} onClick={() => show(x.q, askById(guide, x.id, ctx))}>{x.q}</button>)}
          {allList.length > 0 && <button className="btn more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Sembunyikan topik lain' : `Topik lain (${allList.length} pertanyaan)`}</button>}
          {all && allList.map((x) => <button key={x.id} className="btn" aria-pressed={a?.qaId === x.id} onClick={() => show(x.q, askById(guide, x.id, ctx))}>{x.q}</button>)}
        </div>

        <p className="note">Jawaban diambil dari materi yang sudah tertulis di permainan, bukan dikarang oleh AI. Pertanyaan tentang keadaan pribadi, hukum fikih dan dalil tidak dijawab di sini: tanyakan kepada pembimbing manasik Anda. Pertanyaan yang Anda ketik tidak disimpan. Bertanya tidak mengubah status ibadah di permainan.</p>
      </div>
    </div>
  )
}

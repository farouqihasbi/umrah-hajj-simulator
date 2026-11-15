'use client'
import { useState } from 'react'
import { TALKS } from '../data/hari1'
import { TL_TALKS } from '../data/tl'
import { MW_TALKS } from '../data/mw'
import { MIQAT_TALKS } from '../data/miqat'
import { useGame } from '../state/store'

/** panel percakapan dengan NPC: teks pembuka, pilihan pertanyaan, dan jawaban */
export function TalkPanel() {
  const id = useGame((s) => s.talk)
  const set = useGame((s) => s.set)
  const [answer, setAnswer] = useState<number | null>(null)
  const t = id ? TALKS[id] ?? TL_TALKS[id] ?? MW_TALKS[id] ?? MIQAT_TALKS[id] : null
  if (!t) return null
  return (
    <div className="overlay talk-overlay">
      <div className="panel talk" role="dialog" aria-label={`Percakapan dengan ${t.name}`}>
        <p className="eyebrow">{t.role}</p>
        <h2>{t.name}</h2>
        <p className="lead" aria-live="polite">{answer === null ? t.open : t.options[answer].a}</p>
        <div className="menu-list">
          {t.options.map((o, i) => <button key={i} className="btn" aria-pressed={answer === i} onClick={() => setAnswer(i)}>{o.q}</button>)}
          <button className="btn primary" onClick={() => set({ talk: null })}>{t.close}</button>
        </div>
      </div>
    </div>
  )
}

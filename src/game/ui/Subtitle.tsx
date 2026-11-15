'use client'
import { SUB_SIZES } from '../logic/journey'
import { VOICE_VOLS } from '../logic/subtitle'
import { useGame } from '../state/store'
import { say, stopSpeaking } from './voice'

/** subtitle dari yang sedang dibacakan suara pembimbing; ditaruh di dalam HUD supaya tidak menimpa tombol dan kartu doa */
export function Subtitle() {
  const sub = useGame((s) => s.sub), on = useGame((s) => s.subs), size = useGame((s) => s.subSize)
  if (!sub || !on) return null
  // teks yang sama sudah dibacakan mesin suara, jadi tidak diumumkan ulang oleh pembaca layar
  return (
    <div className="subtitle" aria-hidden="true" data-n={sub.n} data-of={sub.of} style={{ fontSize: `${size}rem` }}>
      <b>{sub.speaker}</b>{sub.text}
    </div>
  )
}

const SIZE_LABEL = ['Normal', 'Besar', 'Lebih besar']
/** pengaturan suara pembimbing dan subtitle (menu utama dan layar jeda) */
export function VoicePicker() {
  const voice = useGame((s) => s.voice), vol = useGame((s) => s.voiceVol), subs = useGame((s) => s.subs), size = useGame((s) => s.subSize)
  const set = useGame((s) => s.set)
  const sample = (v: number) => { set({ voiceVol: v }); if (voice) say('Pembimbing', 'Ini contoh suara pembimbing.') }
  return (
    <>
      <div className="quality">
        <span className="label">Suara pembimbing</span>
        <div className="seg">
          <button className={voice ? 'on' : ''} aria-pressed={voice} onClick={() => set({ voice: true })}>Nyala</button>
          <button className={!voice ? 'on' : ''} aria-pressed={!voice} onClick={() => { set({ voice: false }); stopSpeaking() }}>Mati</button>
        </div>
        <div className="seg" role="group" aria-label="Volume suara pembimbing">
          {VOICE_VOLS.map(([v, t]) => <button key={v} className={vol === v ? 'on' : ''} aria-pressed={vol === v} disabled={!voice} onClick={() => sample(v)}>{t}</button>)}
        </div>
      </div>
      <div className="quality">
        <span className="label">Subtitle suara pembimbing</span>
        <div className="seg">
          <button className={subs ? 'on' : ''} aria-pressed={subs} onClick={() => set({ subs: true })}>Tampil</button>
          <button className={!subs ? 'on' : ''} aria-pressed={!subs} onClick={() => set({ subs: false, sub: null })}>Sembunyi</button>
        </div>
        <div className="seg" role="group" aria-label="Ukuran subtitle">
          {SUB_SIZES.map((v, i) => <button key={v} className={size === v ? 'on' : ''} aria-pressed={size === v} disabled={!subs} onClick={() => set({ subSize: v })}>{SIZE_LABEL[i]}</button>)}
        </div>
        <small className="voice-note">Suara memakai mesin suara bawaan peramban dan membacakan teks bahasa Indonesia saja. Bacaan Arab tidak dibacakan mesin; teksnya ada di buku doa.</small>
      </div>
    </>
  )
}

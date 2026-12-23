'use client'
import { useState } from 'react'
import { APP_VERSION } from '../config/build'
import { LAPOR_WA } from '../config/lapor'
import { stepsFor } from '../data/madinahMission'
import { perf } from '../logic/perf'
import { MAX_NOTE, REPORT_KINDS, browserFamily, buildReport, type ReportKind } from '../logic/report'
import { PHASE_LABEL, QUALITY, isMadinah, useGame } from '../state/store'

/** bagian permainan yang sedang dibuka, dari state permainan saja */
function placeText(): string {
  const s = useGame.getState()
  if (s.screen === 'menu') return 'menu utama'
  const steps = stepsFor(s.mode)
  return isMadinah(s.mode) ? `misi ${s.mode}, langkah ${Math.min(s.mission.index + 1, steps?.length ?? 1)}, tempat ${s.zone}` : `${s.mode}, tahap ${PHASE_LABEL[s.phase]}`
}

/** layar "Lapor masalah": seluruh isi laporan terlihat sebelum dibagikan; situs tidak mengirim atau menyimpan apa pun */
export function ReportScreen() {
  const set = useGame((s) => s.set), quality = useGame((s) => s.quality), auto = useGame((s) => s.qualityAuto)
  const [kind, setKind] = useState<ReportKind | null>(null), [note, setNote] = useState(''), [done, setDone] = useState('')
  const [place] = useState(placeText)
  const text = kind && buildReport(kind, note, {
    version: APP_VERSION, place, quality: QUALITY[quality].label, auto, fps: perf.fps, minFps: perf.min,
    screen: `${window.innerWidth}×${window.innerHeight}`, browser: browserFamily(navigator.userAgent), offline: !navigator.onLine,
  })
  const copy = async () => {
    try { await navigator.clipboard.writeText(text!); setDone('Sudah disalin. Tempelkan di pesan untuk pembimbing atau petugas travel Anda.') }
    catch { setDone('Belum bisa menyalin otomatis. Tekan lama teks laporan di atas, lalu pilih Salin.') }
  }
  const share = async () => { try { await navigator.share({ text: text! }); setDone('Terima kasih, laporan Anda sudah dibagikan.') } catch { /* dibatalkan pengguna */ } }
  const canShare = typeof navigator !== 'undefined' && !!navigator.share
  return (
    <div className="overlay book-overlay on-top guide">
      <div className="panel book learn" role="dialog" aria-label="Lapor masalah">
        <div className="book-head"><h2>Lapor masalah</h2><button className="btn primary" onClick={() => set({ reportOpen: false })}>Tutup</button></div>
        <p className="lead">Apa yang terjadi?</p>
        <div className="menu-list" role="group" aria-label="Jenis masalah">
          {REPORT_KINDS.filter((k) => !kind || k.id === kind).map((k) => <button key={k.id} data-lapor={k.id} className={kind === k.id ? 'btn option right' : 'btn option'} aria-pressed={kind === k.id} onClick={() => { setKind(k.id); setDone('') }}>{k.label}</button>)}
        </div>
        {kind && (
          <>
            <button className="mini-btn" onClick={() => { setKind(null); setDone('') }}>Ganti jenis masalah</button>
            <label className="label" htmlFor="lapor-cerita">Ceritakan singkat (boleh dikosongkan)</label>
            <textarea id="lapor-cerita" className="report-note" rows={3} maxLength={MAX_NOTE} value={note} onChange={(e) => { setNote(e.target.value); setDone('') }} onKeyDown={(e) => { if (e.key === 'Escape') set({ reportOpen: false }) }} placeholder="Contoh: putaran ketiga tidak bertambah" />
            <p className="note">Tidak perlu menulis nama, nomor HP, atau nomor paspor.</p>
            <span className="label">Isi laporan yang akan dibagikan</span>
            <pre className="report-text" data-laporan>{text}</pre>
            <div className="menu-list">
              {LAPOR_WA && <a className="btn primary big" href={`https://wa.me/${LAPOR_WA}?text=${encodeURIComponent(text!)}`} target="_blank" rel="noreferrer">Kirim lewat WhatsApp</a>}
              {canShare && <button className={LAPOR_WA ? 'btn' : 'btn primary big'} onClick={share}>Bagikan laporan</button>}
              <button className={LAPOR_WA || canShare ? 'btn' : 'btn primary big'} onClick={copy}>Salin laporan</button>
            </div>
            {done && <p className="lead" role="status">{done}</p>}
          </>
        )}
        <p className="note">Simulator ini tidak mengirim atau menyimpan laporan. Laporan baru sampai ke orang lain bila Anda sendiri yang membagikannya.</p>
      </div>
    </div>
  )
}

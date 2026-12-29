import { chunkMs, splitSubtitle, voiceText } from '../logic/subtitle'
import { useGame } from '../state/store'

/**
 * Suara pembimbing dan subtitle.
 *
 * `say` membacakan teks penggal demi penggal dengan suara bawaan peramban (Web Speech API) dan menampilkan penggal yang
 * sedang dibacakan sebagai subtitle (`store.sub`). Bila peramban tidak punya mesin suara, penggal berganti menurut waktu.
 * Selagi adzan berkumandang pembimbing diam; penggalnya tetap tampil menurut waktu.
 * Huruf Arab tidak dibacakan mesin (`voiceText`).
 */
let timer: ReturnType<typeof setTimeout> | undefined
/** bertambah setiap ada ucapan baru atau ucapan dihentikan; ucapan lama berhenti sendiri saat nomornya tidak cocok */
let token = 0

export function say(speaker: string, text: string, opts: { caption?: boolean } = {}) {
  halt()
  const my = ++token
  const g = useGame.getState()
  const chunks = splitSubtitle(text)
  const caption = opts.caption !== false && g.subs
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  const canSpeak = !!synth && typeof SpeechSynthesisUtterance !== 'undefined' && g.voiceVol > 0 && !g.azan
  const step = (i: number) => {
    if (my !== token) return
    if (i >= chunks.length) { if (caption) useGame.setState({ sub: null }); return }
    if (caption) useGame.setState({ sub: { speaker, text: chunks[i], n: i + 1, of: chunks.length } })
    let moved = false
    const next = () => { if (moved || my !== token) return; moved = true; clearTimeout(timer); step(i + 1) }
    const spoken = voiceText(chunks[i]), began = Date.now(), read = chunkMs(chunks[i])
    /** suara gagal atau selesai terlalu cepat (mis. perangkat tanpa suara bahasa Indonesia): penggal tetap tampil selama waktu bacanya */
    const byClock = () => { if (moved || my !== token) return; clearTimeout(timer); timer = setTimeout(next, Math.max(0, read - (Date.now() - began))) }
    let speaking = false
    if (canSpeak && spoken) {
      try {
        const u = new SpeechSynthesisUtterance(spoken)
        u.lang = 'id-ID'
        u.volume = g.voiceVol
        u.onend = () => (Date.now() - began < read * 0.4 ? byClock() : next())
        u.onerror = byClock
        synth!.speak(u)
        speaking = true
      } catch { /* browser tanpa dukungan suara: subtitle tetap berjalan menurut waktu */ }
    }
    // dengan suara: waktu hanya pengaman bila peramban tidak mengirim tanda selesai
    timer = setTimeout(next, speaking ? read * 2 + 2000 : read)
  }
  step(0)
}

/** Bacakan teks panduan sebagai pembimbing. */
export function speak(text: string) { say('Pembimbing', text) }

function halt() {
  token++
  clearTimeout(timer)
  try { window.speechSynthesis?.cancel() } catch { /* abaikan */ }
}
export function stopSpeaking() {
  halt()
  if (useGame.getState().sub) useGame.setState({ sub: null })
}

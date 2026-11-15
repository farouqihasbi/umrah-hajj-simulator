/** Bacakan teks panduan dengan suara bawaan browser (Web Speech API), bila tersedia. */
export function speak(text: string) {
  try {
    const s = window.speechSynthesis
    if (!s) return
    s.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'id-ID'
    s.speak(u)
  } catch { /* browser tanpa dukungan suara: diam saja */ }
}
export function stopSpeaking() {
  try { window.speechSynthesis?.cancel() } catch { /* abaikan */ }
}

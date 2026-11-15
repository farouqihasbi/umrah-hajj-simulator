/**
 * Subtitle dan teks suara pembimbing (fungsi murni, tanpa peramban).
 *
 * - Subtitle adalah teks dari apa yang sedang dibacakan suara pembimbing, dipotong menjadi penggal pendek.
 * - Mesin suara (Web Speech API, bahasa Indonesia) TIDAK membacakan huruf Arab: `voiceText` membuangnya.
 *   Bacaan Arab hanya ditampilkan di buku doa dan kartu doa; audio bacaan menunggu rekaman yang sah dan sudah ditinjau.
 */
export interface SubLine { speaker: string; text: string; n: number; of: number }

/** panjang maksimum satu penggal subtitle (karakter) */
export const SUB_MAX = 84
/** lama minimum dan maksimum satu penggal tampil bila tidak ada suara yang menandai selesainya (milidetik) */
export const SUB_MIN_MS = 1800
export const SUB_MAX_MS = 9000
const MS_PER_CHAR = 65

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+/g
const SALAWAT = /ﷺ/g

/** teks yang diberikan ke mesin suara: lambang shalawat dibaca sebagai kata, huruf Arab lain dibuang, spasi dirapikan */
export function voiceText(text: string): string {
  return text.replace(SALAWAT, " shallallahu 'alaihi wa sallam ").replace(ARABIC, ' ').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim()
}

/** potong teks menjadi penggal subtitle: per kalimat lebih dulu, lalu per kata bila kalimatnya masih terlalu panjang */
export function splitSubtitle(text: string, max = SUB_MAX): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const sentences = clean.match(/[^.!?;]+[.!?;]*["')\]]*\s*/g) ?? [clean]
  const out: string[] = []
  let cur = ''
  const push = () => { if (cur.trim()) out.push(cur.trim()); cur = '' }
  for (const raw of sentences) {
    const s = raw.trim()
    if (!s) continue
    if (cur && (cur + ' ' + s).length <= max) { cur += ' ' + s; continue }
    push()
    if (s.length <= max) { cur = s; continue }
    for (const w of s.split(' ')) {
      if (cur && (cur + ' ' + w).length > max) push()
      cur = cur ? cur + ' ' + w : w
    }
  }
  push()
  return out
}

/** lama satu penggal tampil bila diatur oleh waktu (suara mati di tengah jalan atau peramban tanpa mesin suara) */
export const chunkMs = (chunk: string): number => Math.min(SUB_MAX_MS, Math.max(SUB_MIN_MS, chunk.length * MS_PER_CHAR))

/** penggal yang tampil pada waktu `elapsed` sejak mulai; -1 bila seluruh teks sudah lewat */
export function chunkAt(chunks: string[], elapsed: number): number {
  let t = 0
  for (let i = 0; i < chunks.length; i++) { t += chunkMs(chunks[i]); if (elapsed < t) return i }
  return -1
}

/** volume suara pembimbing yang bisa dipilih (0..1) */
export const VOICE_VOLS: [number, string][] = [[0.3, 'Pelan'], [0.6, 'Sedang'], [1, 'Penuh']]

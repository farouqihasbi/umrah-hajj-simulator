// Enam langkah umrah untuk bilah kemajuan, panel "Langkah umrah", dan pindah tahap di Mode Belajar (tanpa rendering).
import { newSai, type SaiState } from './sai'
import { newTawaf, type TawafState } from './tawaf'

export type LangkahId = 'ihram' | 'tawaf' | 'maqam' | 'zamzam' | 'sai' | 'tahallul'
export const LANGKAH_IDS: LangkahId[] = ['ihram', 'tawaf', 'maqam', 'zamzam', 'sai', 'tahallul']

/** langkah yang sedang dijalani; null di luar umrah */
export function langkahKini(mode: string, phase: string): LangkahId | null {
  if (mode === 'miqat' || mode === 'keMakkah') return 'ihram'
  if (mode !== 'umrah' && mode !== 'sai') return null
  switch (phase) {
    case 'toStart': case 'tawaf': return 'tawaf'
    case 'maqam': return 'maqam'
    case 'zamzam': return 'zamzam'
    case 'toSafa': case 'sai': return 'sai'
    case 'tahallul': return 'tahallul'
    default: return null
  }
}

/** pindah tahap hanya untuk belajar: Mode Belajar di Masjidil Haram. Ihram tidak ikut, karena tempatnya di miqat */
export const bisaPindah = (mode: string, learn: string, id: LangkahId): boolean => mode === 'umrah' && learn === 'belajar' && id !== 'ihram'

/** keadaan awal satu tahap. Hitungan tahap yang dituju dan sesudahnya mulai dari nol; hitungan tahap sebelumnya dibiarkan apa adanya */
export function awalTahap(id: Exclude<LangkahId, 'ihram'>, tawaf: TawafState, sai: SaiState): { phase: 'toStart' | 'maqam' | 'zamzam' | 'toSafa' | 'tahallul'; tawaf: TawafState; sai: SaiState } {
  // tawaf yang baru setengah jalan lalu dilompati tidak boleh dilanjutkan diam-diam: dihitung belum dikerjakan
  const t = tawaf.done ? tawaf : newTawaf()
  switch (id) {
    case 'tawaf': return { phase: 'toStart', tawaf: newTawaf(), sai: newSai() }
    case 'maqam': return { phase: 'maqam', tawaf: t, sai: newSai() }
    case 'zamzam': return { phase: 'zamzam', tawaf: t, sai: newSai() }
    case 'sai': return { phase: 'toSafa', tawaf: t, sai: newSai() }
    case 'tahallul': return { phase: 'tahallul', tawaf: t, sai: sai.done ? sai : newSai() }
  }
}

/** rukun yang belum dikerjakan penuh di permainan ini; bila tidak kosong, umrah tidak dicatat selesai dan sertifikat tidak terbit */
export const belumLengkap = (tawaf: { done: boolean }, sai: { done: boolean }): ('tawaf' | 'sai')[] => [...(tawaf.done ? [] : ['tawaf' as const]), ...(sai.done ? [] : ['sai' as const])]

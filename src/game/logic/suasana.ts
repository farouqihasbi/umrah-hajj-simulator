import type { TimeOfDay } from '../config/timeOfDay'
import type { Mode } from '../state/store'

/** jam mulai tiap suasana, menurut jam perangkat pemain (jam HP mengikuti tempat pemain berada; GPS tidak dibaca) */
// shortcut: batas tetap yang cocok untuk siang sekitar 12 jam seperti di Indonesia; pakai tinggi matahari bila banyak pemain di lintang tinggi
const MULAI: [number, TimeOfDay][] = [[4, 'subuh'], [6, 'pagi'], [11, 'siang'], [15, 'sore'], [17.5, 'magrib'], [19, 'isya'], [22, 'malam']]

/** suasana pada jam setempat (0 sampai 24, boleh pecahan). PERKIRAAN SUASANA, bukan jadwal shalat. */
export const suasanaPada = (jam: number): TimeOfDay => MULAI.findLast(([mulai]) => jam >= mulai)?.[1] ?? 'malam'
export const suasanaSetempat = (d: Date): TimeOfDay => suasanaPada(d.getHours() + d.getMinutes() / 60)

/** latihan haji mengikuti waktu manasik, dan cerita hari pertama berlangsung pagi: keduanya tidak mengikuti jam pemain */
export const ikutJamPemain = (mode: Mode) => mode !== 'haji' && mode !== 'hari1'

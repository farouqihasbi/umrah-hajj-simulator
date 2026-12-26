import type { TimeOfDay } from '../config/timeOfDay'
import type { Mode } from '../state/store'
import { jamSaudi, waktuMatahari } from './matahari'

/** suasana di Tanah Suci pada saat `d`, menurut letak matahari di Makkah hari itu. PERKIRAAN SUASANA, bukan jadwal shalat. */
export function suasanaSaudi(d: Date): TimeOfDay {
  const j = jamSaudi(d), w = waktuMatahari(d)
  const mulai: [number, TimeOfDay][] = [[w.fajar, 'subuh'], [w.terbit, 'pagi'], [w.zawal, 'siang'], [w.asar, 'sore'], [w.terbenam, 'magrib'], [w.isya, 'isya'], [22, 'malam']]
  return mulai.findLast(([m]) => j >= m)?.[1] ?? 'malam'
}
/** latihan haji mengikuti waktu manasik, dan cerita hari pertama berlangsung pagi: keduanya tidak mengikuti jam Arab Saudi */
export const ikutJamSaudi = (mode: Mode) => mode !== 'haji' && mode !== 'hari1'
/** alat uji `?jam=17.45`: hari ini pada jam Saudi itu */
export function jamUji(teks: string | null, kini: Date): Date | null {
  const m = teks?.match(/^(\d{1,2})[.:](\d{2})$/)
  return m ? new Date(kini.getTime() + (Number(m[1]) + Number(m[2]) / 60 - jamSaudi(kini)) * 3600000) : null
}

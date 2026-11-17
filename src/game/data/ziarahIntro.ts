import { KB_BY_ID, REVIEW_LABEL } from './kb'
import type { Pt, Step } from '../logic/mission'

/**
 * Pengantar mutawwif di awal misi ziarah sejarah (Expansion Pack modul 3 dan 4): ziarah ini wisata sejarah, bukan bagian
 * dari ibadah umrah. Kalimatnya DIAMBIL dari knowledge base (topik `ziarahSejarah`), tidak diketik ulang di sini, dan
 * ditampilkan bersama status peninjauan topik itu.
 */
const T = KB_BY_ID.ziarahSejarah
export const ZIARAH_INTRO = {
  title: 'Mutawwif: tentang ziarah sejarah',
  body: `${T.summary} ${T.points[0]} (${REVIEW_LABEL[T.review]} · bukan rujukan resmi)`,
}
/** langkah pertama misi ziarah sejarah: dengarkan pengantar mutawwif di titik `at` */
export const introStep = (zone: string, at: Pt): Step => ({
  id: 'pengantar', zone, kind: 'interact', text: 'Dengarkan pengantar mutawwif sebelum berangkat', route: [at], prompt: 'Dengarkan pengantar mutawwif', card: ZIARAH_INTRO,
})

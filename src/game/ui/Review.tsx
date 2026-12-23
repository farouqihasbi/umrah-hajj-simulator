import type { Dua } from '../data/duas'
import { reviewText, reviewed, type Reviewed } from '../data/review'

/** label status peninjauan: selalu tampil di samping materi doa dan hukum */
export function ReviewTag({ of }: { of: Reviewed }) {
  return <span className={reviewed(of) ? 'review ok' : 'review'} data-review={of.review}>{reviewText(of)}</span>
}
/** baris sumber satu doa beserta status peninjauannya */
export function DuaSource({ d }: { d: Dua }) {
  return <div className="source">{d.specific ? 'Sumber' : 'Catatan'}: {d.source} · <ReviewTag of={d} /></div>
}

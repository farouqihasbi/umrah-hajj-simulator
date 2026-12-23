/**
 * Status peninjauan materi (doa, hukum, panduan). Status HANYA diubah oleh pemilik proyek berdasarkan jawaban pembimbing manasik.
 * Selama belum ditinjau, antarmuka wajib menampilkan `REVIEW_LABEL` di samping materinya.
 */
export type ReviewStatus = 'BELUM_DITINJAU' | 'DITINJAU'
export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  BELUM_DITINJAU: 'belum ditinjau pembimbing manasik',
  DITINJAU: 'sudah ditinjau',
}
export interface Reviewed {
  review: ReviewStatus
  /** nama peninjau; wajib diisi bila `review` = 'DITINJAU' */
  reviewer?: string
}
/** materi berstatus DITINJAU tanpa nama peninjau tetap dianggap belum ditinjau */
export const reviewed = (r: Reviewed): boolean => r.review === 'DITINJAU' && !!r.reviewer?.trim()
export const reviewText = (r: Reviewed): string => (reviewed(r) ? `${REVIEW_LABEL.DITINJAU} oleh ${r.reviewer}` : REVIEW_LABEL.BELUM_DITINJAU)

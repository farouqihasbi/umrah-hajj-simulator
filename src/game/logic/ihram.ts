// Mesin status ritual ihram (tanpa rendering). Status ini TERPISAH dari busana (lemari pakaian) dan dari langkah misi:
// - memakai kain ihram tidak mengubah status ini;
// - status hanya berubah lewat peristiwa manasik: persiapan, niat di miqat, mulai umrah, tahallul;
// - pindah tempat (bus, hotel, toko) tidak pernah mengubahnya.
// Urutan dan istilahnya mengikuti yang umum diajarkan; rinciannya perlu ditinjau pembimbing manasik.
export type IhramState = 'NOT_PREPARED' | 'PREPARING' | 'READY_FOR_IHRAM' | 'IN_IHRAM' | 'UMRAH_IN_PROGRESS' | 'TAHALLUL_COMPLETE'
export type IhramEvent = 'startPrep' | 'ready' | 'niat' | 'startUmrah' | 'tahallul'
export const IHRAM_ORDER: IhramState[] = ['NOT_PREPARED', 'PREPARING', 'READY_FOR_IHRAM', 'IN_IHRAM', 'UMRAH_IN_PROGRESS', 'TAHALLUL_COMPLETE']
export const IHRAM_LABEL: Record<IhramState, string> = {
  NOT_PREPARED: 'belum bersiap', PREPARING: 'sedang bersiap', READY_FOR_IHRAM: 'siap berniat (belum berihram)',
  IN_IHRAM: 'berihram', UMRAH_IN_PROGRESS: 'berihram · umrah berlangsung', TAHALLUL_COMPLETE: 'selesai tahallul',
}
const STEP: Record<IhramEvent, { from: IhramState[]; to: IhramState }> = {
  startPrep: { from: ['NOT_PREPARED'], to: 'PREPARING' },
  ready: { from: ['PREPARING'], to: 'READY_FOR_IHRAM' },
  niat: { from: ['READY_FOR_IHRAM'], to: 'IN_IHRAM' },
  startUmrah: { from: ['IN_IHRAM'], to: 'UMRAH_IN_PROGRESS' },
  tahallul: { from: ['UMRAH_IN_PROGRESS'], to: 'TAHALLUL_COMPLETE' },
}
/** status berikutnya; peristiwa yang tidak sesuai urutan diabaikan (status tetap) */
export function ihramNext(s: IhramState, e: IhramEvent): IhramState {
  const t = STEP[e]
  return t.from.includes(s) ? t.to : s
}
/** sedang dalam keadaan ihram (sejak niat sampai tahallul) */
export const inIhram = (s: IhramState): boolean => s === 'IN_IHRAM' || s === 'UMRAH_IN_PROGRESS'
/** mode terpandu: perjalanan melewati miqat menuju Makkah hanya dilanjutkan bila sudah berihram */
export const canPassMiqat = (s: IhramState): boolean => inIhram(s)
/** syarat tampilan sebelum langkah niat di simulasi: pria sudah mengenakan dua lembar kain ihram; wanita berbusana longgar dan berhijab (selalu demikian di permainan) */
export const clothedForIhram = (female: boolean, prepIhram: boolean): boolean => female || prepIhram

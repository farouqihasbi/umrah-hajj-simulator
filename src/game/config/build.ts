/** Nilai yang diisi saat build oleh next.config.mjs: sidik isi berkas model dan versi kode. */
const HASHES: Record<string, string> = (() => { try { return JSON.parse(process.env.NEXT_PUBLIC_ASSET_HASHES ?? '{}') } catch { return {} } })()
/** alamat berkas di public/ beserta sidik isinya, supaya versi baru tidak pernah tertukar dengan simpanan versi lama */
export const assetUrl = (path: string): string => (HASHES[path] ? `${path}?v=${HASHES[path]}` : path)
/** versi kode yang sedang berjalan (tujuh huruf pertama commit), dipakai di laporan masalah */
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || 'lokal'
/** nama simpanan pemain di localStorage */
export const SAVE_KEY = 'umrah-hajj-sim-v4'

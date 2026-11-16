// Pemilihan tingkat detail menurut jarak kamera (murni, tanpa rendering).
/**
 * Model detail dipakai bila kamera lebih dekat dari `near`; setelah itu baru dilepas bila kamera lebih jauh dari `near + band`.
 * Selisih `band` mencegah model berganti-ganti saat kamera berada tepat di batas.
 */
export function detailOn(dist: number, wasOn: boolean, near: number, band: number): boolean {
  return wasOn ? dist < near + band : dist < near
}
/** Ka'bah dari balok sungguhan dipakai sampai jarak ini (meter); lebih jauh dari itu baloknya lebih kecil dari satu piksel di layar HP */
export const KAABA_NEAR = 110
export const KAABA_BAND = 12

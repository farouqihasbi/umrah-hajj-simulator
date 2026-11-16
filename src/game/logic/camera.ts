// Jarak kamera orang ketiga terhadap penghalang (murni, tanpa rendering).
/** jarak yang disisakan di depan penghalang supaya bidang dekat kamera tidak memotong dinding */
export const CAM_MARGIN = 0.45
/** kamera tidak ditarik lebih dekat dari ini ke kepala pemain */
export const CAM_MIN = 1.1

/**
 * Jarak kamera dari titik pandang (kepala pemain) di sepanjang garis ke posisi yang diinginkan.
 * `hit` = jarak ke penghalang pertama di garis itu, atau null bila garisnya bebas.
 * Bebas: jarak yang diinginkan. Terhalang: tepat di depan penghalang, tetapi tidak lebih dekat dari CAM_MIN
 * dan tidak pernah lebih jauh dari yang diinginkan.
 */
export function clipDistance(wanted: number, hit: number | null): number {
  if (hit === null || hit >= wanted) return wanted
  return Math.min(wanted, Math.max(CAM_MIN, hit - CAM_MARGIN))
}

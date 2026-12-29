import { UP_BOX } from './masaaUpper'
import { MASAA_MID_X } from './world'
import type { Pt } from './haram'

/**
 * Kubah segi delapan di atas ujung Marwah (docs/RISET-FASAD.md, "Kubah Marwah").
 *  - DARI PETA (OSM way 136524024 lewat Overture 2026-12-16): segi delapan berjari-jari 19,1 m sampai sudutnya, atap limas setinggi 5 m, puncak 44 m, sejajar sumbu Mas'a.
 *  - DARI FOTO UDARA 2019 (F3): tiga lengkung di tiap sisi, dinding melebar di bawah cucuran, pucuk emas.
 *  - PERKIRAAN: ukuran lengkung dan pucuknya. Letaknya digeser ±16 m ke selatan dari peta, karena bangunan Mas'a di permainan berakhir di `UP_BOX.z0`, lebih pendek daripada aslinya.
 * Angkanya sama dengan `MARWAH` di tools/blender/build_fasad_haram.py. KERANGKA LOKAL Mas'a; tinggi dari atap Mas'a (30 m).
 */
export const MARWAH_ATAP = { sudut: 19.1, dinding: 18.1, cucuran: 9, puncak: 14, lengkung: 3 } as const
/** jarak pusat ke sisi datarnya */
export const MARWAH_SISI = MARWAH_ATAP.sudut * Math.cos(Math.PI / 8)
export const KUBAH_MARWAH: Pt = [MASAA_MID_X, UP_BOX.z0 + MARWAH_SISI + 0.9]

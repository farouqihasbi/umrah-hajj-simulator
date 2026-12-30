import { prayShift, type PrayBody } from '../data/haramPrayer'
/** sikap kerumunan yang duduk di kursi (radian; arti tiap sudut di data/haramPrayer.ts): paha mendatar, betis tegak, tangan di pangkuan */
export const DUDUK_KURSI: PrayBody = { bend: -0.04, leg: -1.47, arm: -0.5, knee: 1.45, fold: 0 }
/** kakinya diletakkan sejauh ini di depan tengah dudukan supaya pinggulnya tepat di atas kursi (m) */
export const KAKI_DEPAN = -prayShift(DUDUK_KURSI.leg, DUDUK_KURSI.knee) - 0.06

import type { Pt } from '../../config/madinah'

/** letak 27 kubah geser di atap perluasan: tiga baris, sembilan lajur, tepat di tengah petak kisi tiang 18 m. Lajur tengah bergeser karena halaman dalam. Susunannya estimasi */
export const SLIDING_DOMES: Pt[] = Array.from({ length: 9 }, (_, c) => -141 + c * 36).flatMap((x) => (x === 3 ? [-259, -223, -187] : [-241, -169, -97]).map((z): Pt => [x, z]))

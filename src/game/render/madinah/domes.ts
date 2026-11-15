import { MQ, type Pt } from '../../config/madinah'

/** letak 27 kubah di atap perluasan: tiga baris, sembilan lajur (susunan pendekatan) */
export const SLIDING_DOMES: Pt[] = (() => {
  const out: Pt[] = []
  for (let c = 0; c < 9; c++) for (const z of [MQ.zNorth + 48, MQ.zNorth + 118, MQ.zNorth + 188]) out.push([MQ.x0 + 40 + c * 40, z])
  return out
})()

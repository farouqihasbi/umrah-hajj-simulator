import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { petakMasaa } from '../render/haram/fasadMasaa'
import { HH } from './haram'
import { UP_BOX } from './masaaUpper'
import { KUBAH_MARWAH, MARWAH_ATAP, MARWAH_SISI } from './ujungMarwah'
import { MASAA, toMasaa } from './world'

/** sudut segi delapan di peta (OSM way 136524024, koordinat dunia) dan pusatnya */
const PETA: [number, number][] = [[83.4, -319], [74.2, -307.6], [75.8, -293], [87.3, -283.9], [101.9, -285.5], [111.1, -296.9], [109.5, -311.5], [98, -320.6]], PUSAT: [number, number] = [92.6, -302.3]
test('kubah Marwah: segi delapan dengan ukuran, arah dan tinggi dari peta', () => {
  const [cx, cz] = toMasaa(...PUSAT)
  for (const p of PETA) { const [x, z] = toMasaa(...p), a = (Math.atan2(x - cx, z - cz) * 180) / Math.PI, sisa = (((a - 22.5) % 45) + 45) % 45; expect(Math.abs(Math.hypot(x - cx, z - cz) - MARWAH_ATAP.sudut)).toBeLessThan(0.5); expect(Math.min(sisa, 45 - sisa)).toBeLessThan(2) }
  expect(HH.masaa + MARWAH_ATAP.puncak).toBe(44); expect(MARWAH_ATAP.puncak - MARWAH_ATAP.cucuran).toBe(5)
  const py = readFileSync(join(import.meta.dir, '../../../tools/blender/build_fasad_haram.py'), 'utf8'), k = MARWAH_ATAP
  expect(py).toContain(`MARWAH = {'sudut': ${k.sudut}, 'dinding': ${k.dinding}, 'cucuran': ${k.cucuran}.0, 'puncak': ${k.puncak}.0, 'lengkung': ${k.lengkung}}`)
})
test('kubah Marwah muat di atap Mas\'a dan menaungi bukit Marwah', () => {
  const [x, z] = KUBAH_MARWAH
  expect(x - MARWAH_SISI).toBeGreaterThan(UP_BOX.x0); expect(x + MARWAH_SISI).toBeLessThan(UP_BOX.x1); expect(z - MARWAH_SISI).toBeGreaterThan(UP_BOX.z0)
  expect(Math.abs(z - MASAA.marwahZ)).toBeLessThan(MARWAH_SISI); expect(Math.abs(z - toMasaa(...PUSAT)[1])).toBeLessThan(17)
  const p = petakMasaa().filter((q) => q.m === 'ms_marwah'); expect(p).toHaveLength(1); expect(p[0].p).toEqual([x, HH.masaa, z]); expect(petakMasaa().filter((q) => q.m === 'ms_kubah')).toHaveLength(1)
})

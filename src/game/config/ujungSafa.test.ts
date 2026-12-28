import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HH, MAIN_OUTER, inPoly } from './haram'
import { JALUR, ruasJalur, tiangJalur } from './jalurAjyad'
import { UP_BOX } from './masaaUpper'
import { MENARA } from './menaraHaram'
import { DENAH_UJUNG, KUBAH_SAFA, UJUNG, UJUNG_PUSAT, UJUNG_R, UJUNG_Z, busurSafa, diUjungSafa } from './ujungSafa'
import { fromMasaa, toMasaa } from './world'
import { blockedAt } from '../data/haramObstacles'

const jarak = (p: [number, number]) => { const [x, z] = toMasaa(...p); return Math.hypot(x, z - UJUNG_PUSAT) - UJUNG_R }
test('busurnya menyambung kedua pojok dinding selatan Mas\'a dan menonjol 12 m di tengah', () => {
  const b = busurSafa(); expect(b[0][0]).toBeCloseTo(UP_BOX.x0, 6); expect(b[0][1]).toBeCloseTo(UP_BOX.z1, 6); expect(b.at(-1)![0]).toBeCloseTo(UP_BOX.x1, 6); expect(b.at(-1)![1]).toBeCloseTo(UP_BOX.z1, 6)
  expect(b[8][1] - UJUNG_Z).toBeCloseTo(UJUNG.tonjol, 6); expect(UJUNG.h).toBe(HH.masaa)
  // kubahnya berdiri seluruhnya di atap Mas'a dan ujungnya
  expect(KUBAH_SAFA[1] + UJUNG.kubah).toBeLessThan(UJUNG_Z + UJUNG.tonjol); expect(UJUNG.kubah).toBeLessThan(UP_BOX.x1)
  const py = readFileSync(join(import.meta.dir, '../../../tools/blender/build_fasad_haram.py'), 'utf8')
  expect(py).toContain(`SAFA = {'half': ${UJUNG.half}, 'tonjol': ${UJUNG.tonjol}.0, 'kubah': ${UJUNG.kubah}, 'leher': ${UJUNG.leher}, 'puncak': ${UJUNG.puncak}.0}`)
})
test('tidak menabrak jalur layang Ajyad, tiangnya, menara, dan dinding masjid', () => {
  for (const r of ruasJalur(JALUR.lebar / 2)) r.forEach((a, i) => { const b = r[(i + 1) % 4]; for (let t = 0; t <= 1; t += 0.05) { const p: [number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (toMasaa(...p)[1] > UJUNG_Z) expect(jarak(p)).toBeGreaterThan(UJUNG.muka + 2) } })
  // orang masih bisa lewat di antara ujungnya dan tiang jalur
  for (const { p } of tiangJalur()) if (toMasaa(...p)[1] > UJUNG_Z) expect(jarak(p)).toBeGreaterThan(UJUNG.muka + 3)
  for (const m of MENARA) expect(diUjungSafa(m.x, m.z, m.w * Math.SQRT2)).toBe(false)
  for (const p of DENAH_UJUNG.slice(1)) expect(inPoly(...p, MAIN_OUTER)).toBe(false)
})
test('padat bagi pemain dan jamaah; bagian dalam Mas\'a di utara dinding selatan tidak berubah', () => {
  const h = (x: number, z: number) => { const p = fromMasaa(x, z); return blockedAt(p[0], 0, p[1]) }
  for (const x of [-15, 0, 15]) { expect(h(x, UJUNG_Z + 2)).toBe('ujung Safa'); expect(h(x, UJUNG_Z + 14)).toBeNull(); expect(diUjungSafa(...fromMasaa(x, UJUNG_Z - 1))).toBe(false) }
})

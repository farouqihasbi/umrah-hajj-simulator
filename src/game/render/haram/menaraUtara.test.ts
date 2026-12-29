import { expect, test } from 'bun:test'
import { HOTELS_NEAR } from '../../config/abraj'
import { MINARETS } from '../../config/haram'
import { WORLD } from '../../config/world'
import { GEDUNG, MENARA_UTARA, TEPI_UTARA, inKompleksUtara, menaraUtara } from '../../config/kompleksUtara'
import { terhadap } from '../../config/perluasanDasar'
import { bentukMenaraUtara } from './menaraUtaraGeo'

const M = menaraUtara(), tri = (b: { badan: { pos: number[] }; kaca: { pos: number[] } }) => (b.badan.pos.length + b.kaca.pos.length) / 9

test('dua menara besar menempel di sisi luar gedung layanan terluar, simetris, dan terpisah dari 13 menara yang bersumber peta', () => {
  expect(M).toHaveLength(2); expect(MINARETS).toHaveLength(13)
  for (const m of M) {
    const k = terhadap(m.a, m.x, m.z); expect(k.r).toBeCloseTo(MENARA_UTARA.r); expect(k.s).toBeCloseTo(m.sisi * MENARA_UTARA.s); expect(Math.sign(m.a)).toBe(m.sisi)
    // tertanam di dinding luar gedung: sebagian di dalam, sebagian menonjol keluar
    expect(MENARA_UTARA.s - MENARA_UTARA.half).toBeLessThan(GEDUNG.half); expect(MENARA_UTARA.s + MENARA_UTARA.half).toBeGreaterThan(GEDUNG.half + 5)
    expect(m.sisi * terhadap(0, m.x, m.z).s).toBeGreaterThan(0); expect(inKompleksUtara(m.x, m.z)).toBe(true)
    // di luar kotak dunia yang bisa dijalani, jadi tidak perlu dinding tabrakan
    expect(m.x + MENARA_UTARA.half * 1.5 < WORLD.minX || m.z + MENARA_UTARA.half * 1.5 < WORLD.minZ).toBe(true)
    for (const v of MINARETS) expect(v.x === m.x && v.z === m.z).toBe(false)
    // tidak menabrak gedung kota
    for (const b of HOTELS_NEAR) for (const [x, z] of b.p) expect(Math.hypot(x - m.x, z - m.z)).toBeGreaterThan(MENARA_UTARA.half * Math.SQRT2)
  }
  expect(MENARA_UTARA.r).toBeGreaterThan(GEDUNG.kepala); expect(MENARA_UTARA.r).toBeLessThan(TEPI_UTARA.r0)
})
test('bentuknya berdiri di tanah, setinggi 400 m, tidak lebih lebar dari cucuran atapnya, dan ringan', () => {
  for (const ringan of [false, true]) {
    const b = bentukMenaraUtara(ringan); let lo = Infinity, hi = 0
    for (const q of [b.badan, b.kaca]) for (let i = 0; i < q.pos.length; i += 3) {
      const [x, y, z] = [q.pos[i], q.pos[i + 1], q.pos[i + 2]]; if (!Number.isFinite(x + y + z)) throw new Error('titik rusak')
      lo = Math.min(lo, y); hi = Math.max(hi, y); if (Math.min(...M.map((m) => Math.hypot(x - m.x, z - m.z))) > 31) throw new Error(`melebar ${x},${y},${z}`)
    }
    expect(lo).toBe(0); expect(Math.abs(hi - MENARA_UTARA.h)).toBeLessThan(1)
  }
  expect(tri(bentukMenaraUtara())).toBeLessThan(12000); expect(tri(bentukMenaraUtara(true))).toBeLessThan(2100)
})

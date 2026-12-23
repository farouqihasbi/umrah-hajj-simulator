import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KAABA } from '../config/world'
import { clothWall } from './kiswah'

test('kiswah tanpa tulisan: tidak ada teks atau huruf Arab yang digambar (keputusan proyek)', () => {
  const src = readFileSync(join(import.meta.dir, 'kiswah.ts'), 'utf8')
  expect(src).not.toMatch(/fillText|strokeText|[\u0600-\u06ff]/)
})

test('kain kiswah: selebar dan setinggi dinding Ka\'bah, tidak menonjol lebih dari 0,25 m, tepinya lurus supaya sudut bertemu rapat', () => {
  for (const w of [KAABA.sizeX, KAABA.sizeZ]) {
    const p = clothWall(w, KAABA.height, 1.3).getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      expect(Math.abs(p.getX(i))).toBeLessThanOrEqual(w / 2 + 1e-4); expect(Math.abs(p.getZ(i))).toBeLessThan(0.25)
      if (Math.abs(Math.abs(p.getX(i)) - w / 2) < 1e-4) expect(Math.abs(p.getZ(i))).toBeLessThan(1e-6)
    }
  }
})

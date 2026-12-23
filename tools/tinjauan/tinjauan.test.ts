import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { DUA_LIST } from '../../src/game/data/duas'
import { KB } from '../../src/game/data/kb'
import { KESALAHAN } from '../../src/game/data/kesalahan'
import { PANDUAN } from '../../src/game/data/panduan'
import { OUT, TANYA, bagian, tinjauan } from './build'

const items = bagian().flatMap((b) => b.items)
describe('daftar tinjauan pembimbing', () => {
  test('docs/TINJAUAN.md sama dengan data permainan (jalankan `bun run tinjauan` bila gagal)', () => {
    expect(readFileSync(OUT, 'utf8')).toBe(tinjauan())
  })
  test('tiap butir punya kode sendiri, isi, dan status', () => {
    expect(new Set(items.map((x) => x.kode)).size).toBe(items.length)
    for (const x of items) { expect(x.isi.join('').trim().length).toBeGreaterThan(3); expect(x.status).not.toBe(''); expect(x.isi.join(' ')).not.toContain('undefined') }
  })
  test('semua doa, kesalahan, panduan, dan penjelasan ikut didaftar beserta sumbernya', () => {
    const kode = new Map(items.map((x) => [x.kode, x]))
    for (const d of DUA_LIST) { const x = kode.get(`D-${d.id}`)!; expect(x.isi).toContain(d.arabic); expect(x.sumber).toBe(d.source) }
    for (const k of KESALAHAN) expect(kode.get(`S-${k.id}`)!.sumber).toContain(k.dalil.sumber)
    for (const p of PANDUAN) expect(kode.get(`P-${p.id}`)!.sumber).toBe(p.sumber)
    for (const t of KB) { expect(kode.has(`M-${t.id}`)).toBe(true); for (const q of t.qa) expect(kode.has(`T-${q.id}`)).toBe(true) }
  })
  test('tiap pertanyaan utama menunjuk butir yang ada', () => { for (const [k] of TANYA) expect(items.some((x) => x.kode === k)).toBe(true) })
})

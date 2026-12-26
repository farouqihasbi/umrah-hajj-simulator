import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOOL_KEYS, isToolLink } from './alatUji'

test('semua kunci alat uji di kode terdaftar, jadi tidak ada yang menulis ke simpanan pemain', () => {
  const root = join(import.meta.dir, '..'), found = new Set<string>()
  for (const f of new Bun.Glob('**/*.{ts,tsx}').scanSync(root)) {
    if (f.includes('.test.')) continue
    const src = readFileSync(join(root, f), 'utf8')
    if (!src.includes('location.search')) continue
    for (const m of src.matchAll(/(?:\bq|\burl|search\))\??\.(?:get|has)\('(\w+)'\)/g)) found.add(m[1])
  }
  expect(found.size).toBeGreaterThan(40)
  expect([...found].filter((k) => !TOOL_KEYS.includes(k))).toEqual([])
})
test('tautan biasa dan tautan yang ditempeli media sosial tetap memakai simpanan pemain', () => {
  expect(isToolLink('')).toBe(false); expect(isToolLink('?fbclid=abc&utm_source=wa')).toBe(false)
  expect(isToolLink('?jurnal=isi')).toBe(true); expect(isToolLink('?utm_source=wa&perjalanan=1')).toBe(true)
})

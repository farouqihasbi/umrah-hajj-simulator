import { describe, expect, test } from 'bun:test'
import { SPEC, SPEC_URL, TIPS, specText } from './spec'

describe('spesifikasi perangkat', () => {
  test('teks yang dibagikan memuat alamat, semua baris dan semua saran', () => {
    const t = specText()
    expect(t).toContain(SPEC_URL)
    for (const r of SPEC) for (const v of [r.item, r.min, r.best]) expect(t).toContain(v)
    for (const v of TIPS) expect(t).toContain(v)
  })
  test('tidak menolak pemain: HP di bawah spesifikasi tetap boleh mencoba', () => expect(specText()).toContain('tetap boleh mencoba'))
})

import { describe, expect, test } from 'bun:test'
import { langsungMain } from './masuk'

describe('halaman perkenalan', () => {
  test('kunjungan biasa melihat perkenalan, termasuk dari tautan iklan', () => {
    expect(langsungMain('', '', false)).toBe(false)
    expect(langsungMain('?fbclid=abc&utm_source=ig', '', false)).toBe(false)
  })
  test('tombol mulai, aplikasi terpasang, dan tautan alat uji langsung ke simulator', () => {
    expect(langsungMain('', '#main', false)).toBe(true)
    expect(langsungMain('', '', true)).toBe(true)
    expect(langsungMain('?autopilot=1', '', false)).toBe(true)
  })
})

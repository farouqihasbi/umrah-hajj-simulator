import { beforeEach, expect, test } from 'bun:test'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { CHAPTERS, newJourney } from '../logic/journey'
import { useGame } from '../state/store'
import { FILM_BAB, FOLDER_BAB, filmBabUrl, nomorBab, sampulBabUrl } from './filmBab'

const root = join(import.meta.dir, '../../..'), g = () => useGame.getState()
beforeEach(() => useGame.setState({ screen: 'menu', journey: newJourney() }))

test('setiap bab punya film dan sampul mendatar serta tegak yang ringan untuk HP', () => {
  expect(Object.keys(FILM_BAB)).toEqual(CHAPTERS.map((c) => c.id))
  for (const c of CHAPTERS) for (const u of ['lebar', 'tegak'] as const) {
    const film = join(root, 'public', filmBabUrl(c.id, u)), sampul = join(root, 'public', sampulBabUrl(c.id, u))
    expect(existsSync(film), film).toBe(true); expect(existsSync(sampul), sampul).toBe(true)
    // satu film saja yang diunduh tiap bab dibuka
    expect(statSync(film).size, film).toBeLessThan(1.5e6); expect(statSync(sampul).size, sampul).toBeLessThan(150e3)
  }
  expect(nomorBab('c1')).toBe(1); expect(nomorBab('c8')).toBe(8)
})
test('bab dibuka lewat layar film; permainannya baru berjalan sesudah tombol mulai ditekan', () => {
  g().bukaBab('c1'); expect(g().screen).toBe('film'); expect(g().journey).toMatchObject({ active: true, current: 'c1' }); expect(g().mode).toBe('tibaMed')
  // simpanan sudah menunjuk ke bab ini, jadi menutup halaman di layar film tidak menghilangkan bab
  expect(g().savedPos).not.toBe(null); expect(g().hasSave()).toBe(true)
  g().mulaiBab(); expect(g().screen).toBe('playing')
  g().set({ screen: 'menu' }); g().mulaiBab(); expect(g().screen).toBe('menu')
})
test('bab yang masih terkunci tidak membuka film', () => {
  g().bukaBab('c5'); expect(g().screen).toBe('menu'); expect(g().journey.current).toBe(null)
})
test('film dan sampulnya tidak ikut diunduh untuk mode tanpa sinyal, dan disimpan peramban menurut nama foldernya', () => {
  expect(readFileSync(join(root, 'tools/pwa/build-sw.mjs'), 'utf8')).toContain('assets\\/(beranda|bab)')
  const v = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')) as { headers: { source: string }[] }
  expect(v.headers.some((h) => h.source.startsWith(`${FOLDER_BAB}/`))).toBe(true)
})

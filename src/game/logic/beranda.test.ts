import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOOL_KEYS, isToolLink } from '../config/alatUji'
import { BABAK, BINGKAI, LANGKAH, TANYA, TEMPAT, bingkaiUrl, filmUrl, fotoUrl, hpUrl, sampulUrl, waktuUrl } from '../data/beranda'
import { TIMES } from '../config/timeOfDay'
import { DUA_LIST } from '../data/duas'
import { babakKe, bacaTujuan, bingkaiKe, bukaan, bukaBeranda, majuGulir, nyalaKata, tautanMain, terdekat, urutanMuat } from './beranda'

const buka = (search = '', jalur = '/') => bukaBeranda(jalur, search, TOOL_KEYS)

test('halaman pembuka adalah halaman utama; tautan lama ?beranda=1 tetap membukanya', () => {
  expect(buka()).toBe(true); expect(buka('?utm_source=wa&fbclid=x')).toBe(true); expect(buka('?beranda=1')).toBe(true)
  expect(TOOL_KEYS).not.toContain('beranda')
})
test('permainan ada di /app, juga untuk ikon aplikasi dan tautan alat uji', () => {
  expect(buka('', '/app')).toBe(false); expect(buka('?spek=1')).toBe(false); expect(buka('?beranda=1&spawn=0,0')).toBe(false)
  const m = JSON.parse(readFileSync(join(import.meta.dir, '../../../public/manifest.webmanifest'), 'utf8'))
  // id tetap '/', supaya aplikasi yang sudah terpasang tidak dianggap aplikasi lain
  expect(m.start_url).toBe('/app'); expect(m.id).toBe('/')
})
test('tombol di halaman pembuka sampai ke permainan dengan pilihannya, dan tidak dianggap tautan alat uji', () => {
  for (const t of ['menu', 'belajar', 'jelajah'] as const) {
    const u = new URL(tautanMain(t), 'https://x')
    expect(u.pathname).toBe('/app'); expect(bacaTujuan(u.search)).toBe(t); expect(isToolLink(u.search)).toBe(false)
  }
  expect(bacaTujuan('?mulai=lain')).toBe('menu')
})
test('fungsinya berdiri sendiri, karena ikut ditulis ke kepala halaman', () => {
  const f = new Function(`return (${bukaBeranda.toString()})`)() as typeof bukaBeranda
  expect(f('/', '', TOOL_KEYS)).toBe(true); expect(f('/', '?mode=free', TOOL_KEYS)).toBe(false)
})
test('gulir memetakan ke gambar dan babak', () => {
  expect(bingkaiKe(-1, 72)).toBe(0); expect(bingkaiKe(1.2, 72)).toBe(71); expect(bingkaiKe(0.5, 73)).toBe(36)
  expect(babakKe(0, [0, 0.2, 0.5])).toBe(0); expect(babakKe(0.2, [0, 0.2, 0.5])).toBe(1); expect(babakKe(1, [0, 0.2, 0.5])).toBe(2)
  const mulai = BABAK.map((b) => b.mulai)
  expect(mulai[0]).toBe(0); expect(mulai).toEqual([...mulai].sort((a, b) => a - b)); expect(mulai.at(-1)).toBeLessThan(1)
})
test('gambar yang belum termuat digantikan yang terdekat, dan semua gambar akhirnya dimuat satu kali', () => {
  expect(terdekat(5, [true, false, false, false, false, false, false, true])).toBe(7); expect(terdekat(0, [false, false])).toBe(-1)
  const u = urutanMuat(72)
  expect(u.slice(0, 9)).toEqual([0, 8, 16, 24, 32, 40, 48, 56, 64]); expect([...u].sort((a, b) => a - b)).toEqual(Array.from({ length: 72 }, (_, i) => i))
})
test('semua gambar halaman pembuka tersedia, dan doanya ada di buku doa', () => {
  const semua = [...(['lebar', 'tegak'] as const).flatMap((u) => Array.from({ length: BINGKAI }, (_, i) => bingkaiUrl(u, i))), ...TIMES.map(waktuUrl), ...(['lebar', 'tegak'] as const).flatMap((u) => [filmUrl(u), sampulUrl(u)]), ...[...TEMPAT, ...LANGKAH].map((t) => fotoUrl(t.gambar)), ...[...LANGKAH.map((l) => l.gambar), ...TIMES.map((t) => `waktu-${t}`), 'atas'].map(hpUrl), ...['layar-hp', 'layar-laptop'].map(fotoUrl)]
  for (const f of semua) expect({ f, ada: existsSync(join(import.meta.dir, '../../../public', f)) }).toEqual({ f, ada: true })
  for (const d of [...LANGKAH.flatMap((l) => l.doa), ...BABAK.flatMap((b) => (b.doa ? [b.doa] : []))]) expect(DUA_LIST.some((x) => x.id === d)).toBe(true)
})
test('kalimat pembuka menyala berurutan sampai semua katanya terang', () => {
  expect(nyalaKata(0, 0, 10)).toBe(0); expect(nyalaKata(1, 9, 10)).toBe(1); expect(nyalaKata(2, 9, 10)).toBe(1)
  for (let i = 1; i < 10; i++) expect(nyalaKata(0.5, i, 10)).toBeLessThanOrEqual(nyalaKata(0.5, i - 1, 10))
})
test('kemajuan gulir dan bukaan lingkaran tidak pernah keluar batas', () => {
  expect(majuGulir(100, 2000, 800)).toBe(0); expect(majuGulir(-600, 2000, 800)).toBe(0.5); expect(majuGulir(-5000, 2000, 800)).toBe(1); expect(majuGulir(0, 800, 800)).toBe(0)
  expect(bukaan(0)).toBe(1); expect(bukaan(0.7)).toBeCloseTo(0.24); expect(bukaan(1)).toBeCloseTo(0)
  for (let p = 0.01; p <= 1; p += 0.01) expect(bukaan(p)).toBeLessThanOrEqual(bukaan(p - 0.01) + 1e-9)
})

test('kredit peta, label belum ditinjau, dan "bukan pengganti manasik" tetap ada di tanya jawab', () => {
  const isi = TANYA.map((q) => q.t + ' ' + q.j).join(' ')
  expect(isi).toContain('© kontributor OpenStreetMap'); expect(isi).toContain('belum ditinjau pembimbing manasik'); expect(isi).toContain('Tetap ikuti manasik')
})

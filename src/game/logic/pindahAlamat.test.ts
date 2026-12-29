import { describe, expect, test } from 'bun:test'
import { bacaPindahan, belumAdaProgres, tautanPindah } from './pindahAlamat'

const simpanan = (state: object) => JSON.stringify({ version: 4, state })
describe('pindah alamat', () => {
  test('simpanan sampai utuh, termasuk huruf Arab dan tanda khusus', () => {
    const s = simpanan({ notes: 'لبيك # & % "catatan"\nbaris dua', journey: { done: ['c1'] } })
    const u = new URL(tautanPindah('?spek=1', s))
    expect(u.host).toBe('simulator.kloterin.id')
    expect(u.search).toBe('?spek=1')
    expect(bacaPindahan(u.hash)).toBe(s)
  })
  test('tanpa simpanan atau simpanan terlalu besar: tautan tetap bersih', () => {
    expect(tautanPindah('', null)).toBe('https://simulator.kloterin.id/')
    expect(tautanPindah('', simpanan({ notes: 'a'.repeat(600_000) }))).toBe('https://simulator.kloterin.id/')
  })
  test('isi rusak ditolak', () => {
    for (const h of ['', '#lain', '#pindah=', '#pindah=%', '#pindah=abc', '#pindah=null', '#pindah=%7B%22version%22%3A4%7D']) expect(bacaPindahan(h)).toBeNull()
  })
  test('hanya simpanan tanpa progres yang boleh diganti', () => {
    expect(belumAdaProgres(null)).toBe(true)
    expect(belumAdaProgres(simpanan({ progress: { jamaah: [], explorer: [] }, journey: { done: [] }, learned: [], notes: '', cert: null }))).toBe(true)
    expect(belumAdaProgres(simpanan({ progress: { jamaah: ['umrah'] } }))).toBe(false)
    expect(belumAdaProgres(simpanan({ journey: { done: ['c1'] } }))).toBe(false)
    expect(belumAdaProgres(simpanan({ notes: 'catatan' }))).toBe(false)
  })
})

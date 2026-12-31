import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BALKON, LEMARI, LEMARI_TINGGI, QB, QUBA_BIG, QUBA_LINES, QUBA_PIER, qrow, qubaPiers, qx, qz } from '../../config/madinah'
import type { Tingkat } from '../haram/kumpul'
import { LEMBAR_QD, NAMA_QD, QD, SATUAN_QD, ULANG_QD, bentukQuba, dindingKiblat } from './qubaDalamGeo'
import { DINDING_KIBLAT, KAWAT, QUBA_DALAM_MODULES, QUBA_LAMPS, balkonSlabs, qubaDalamMods, qubaSlabs } from './qubaModules'

const R: Tingkat[] = [0, 1, 2], isi = qubaDalamMods()
const seg = (g?: { getAttribute(n: string): { count: number } }) => (g ? g.getAttribute('position').count / 3 : 0)

test('tiap benda dalam Quba terpasang, makin ringan di kejauhan, titiknya sah, dan muat di bola pembungkusnya', () => {
  for (const n of NAMA_QD) {
    const b = R.map((r) => bentukQuba(n, r)), t = b.map((d) => seg(d.gambar) + seg(d.nyala)), m = QUBA_DALAM_MODULES[n]
    expect(isi[n].length, n).toBeGreaterThan(0); expect(t[0], n).toBeLessThan(3000); expect(t[1], n).toBeLessThanOrEqual(t[0]); expect(t[2], n).toBeLessThanOrEqual(t[1]); expect(t[2], n).toBeGreaterThan(0)
    for (const d of b) for (const g of [d.gambar, d.nyala]) { if (!g) continue; const p = g.getAttribute('position').array, u = g.getAttribute('uv').array; expect([...p, ...g.getAttribute('normal').array, ...u].every(Number.isFinite), n).toBe(true); for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i], p[i + 1] - m.cy, p[i + 2]) > m.r + 1) throw new Error(`${n} keluar dari bola pembungkusnya`) }
  }
  expect(seg(dindingKiblat(DINDING_KIBLAT.sisi).gambar)).toBeLessThan(3000)
})

test('petak lembar gambar muat, tidak bertumpuk, dan bidang kaligrafi hanya kosong bertanda', () => {
  const l = Object.entries(SATUAN_QD), dasar = Object.keys(ULANG_QD).length * 192
  for (const [n, [x, y, w, h]] of l) { expect(y, n).toBeGreaterThanOrEqual(dasar); expect(x + w, n).toBeLessThanOrEqual(LEMBAR_QD[0]); expect(y + h, n).toBeLessThanOrEqual(LEMBAR_QD[1]); for (const [m, [a, b, c, d]] of l) if (m !== n) expect(x < a + c && a < x + w && y < b + d && b < y + h, `${n} dan ${m}`).toBe(false) }
  const s = readFileSync(join(import.meta.dir, 'qubaDalamTex.ts'), 'utf8'); expect(s).toContain('perlu aset kaligrafi'); expect(/[\u0600-\u06ff]/.test(s)).toBe(false)
})

test('tepi selatan halaman: satu lengkung besar terbuka di tengah, diapit pasangan tiang; mihrab terlihat dari halaman', () => {
  const row = qubaPiers().filter(([, z]) => Math.abs(z - qz(qrow(1))) < 0.01).map(([x]) => x - qx(0)).sort((a, b) => a - b)
  const [a, b] = QUBA_BIG.cluster, k = [a, b, ...QUBA_LINES.slice(2)]; row.forEach((x, i) => expect(x).toBeCloseTo([...k.map((v) => -v).reverse(), ...k][i], 6)); expect(row.length).toBe(10)
  // dari tengah halaman ke relung mihrab tidak ada balok setinggi mata sampai 5 m
  for (const s of qubaSlabs()) if (s.y0 < 5) expect(Math.abs(s.x - 640) < s.w / 2 + 0.9 && s.z - s.d / 2 < DINDING_KIBLAT.p[2] && s.z + s.d / 2 > QB.court.z0 + 5).toBe(false)
})

test('lemari tinggi berdiri di sela pasangan tiang, tidak menembus tiang, dan lebih rendah dari kepala tiang', () => {
  expect(LEMARI_TINGGI.length).toBe(20); expect(LEMARI.h).toBeLessThan(4)
  for (const [x, d, r] of LEMARI_TINGGI) {
    const side = Math.abs(Math.sin(r)) > 0.5, cx = qx(x) + (LEMARI.tebal / 2) * Math.sin(r), cz = qz(d) + (LEMARI.tebal / 2) * Math.cos(r), hx = (side ? LEMARI.tebal : LEMARI.lebar) / 2, hz = (side ? LEMARI.lebar : LEMARI.tebal) / 2
    for (const [px, pz] of qubaPiers()) expect(Math.abs(px - cx) < hx + QUBA_PIER - 0.001 && Math.abs(pz - cz) < hz + QUBA_PIER - 0.001).toBe(false)
  }
})

test('balkon, kawat dan lampu berada di atas kepala orang; relung mihrab dan mimbar di bawah lengkungnya', () => {
  for (const s of balkonSlabs()) { expect(s.y0).toBeGreaterThan(4.5); expect(s.z + s.d / 2).toBeLessThan(QB.court.z0) }
  expect(BALKON.d1).toBeLessThan(qrow(10)); expect(KAWAT.d.every((d) => d > qrow(1) && d < qrow(6))).toBe(true)
  const bawah = (n: 'qd_lampu' | 'qd_lampu_rendah') => { const g = bentukQuba(n, 0).nyala!; g.computeBoundingBox(); return g.boundingBox!.min.y }
  for (const m of isi.qd_lampu) expect(m.p[1] + bawah('qd_lampu') * (m.s?.[1] ?? 1)).toBeGreaterThan(5.5); for (const m of isi.qd_lampu_rendah) expect(m.p[1] + bawah('qd_lampu_rendah') * m.s![1]).toBeGreaterThan(3.3)
  expect(isi.qd_lampu.length).toBe(QUBA_LAMPS.length + 56); expect(QD.puncak).toBeLessThan(QD.bukaH); expect(QD.mimbar.h).toBeLessThan(11)
})

import { describe, expect, test } from 'bun:test'
import type * as THREE from 'three'
import { UPPER_H } from '../../config/fahd'
import { HH, MAIN_OUTER, RING, RING_OUTER, RING_SIDES, distPoly, distSeg, floor2OldColumns, inPoly } from '../../config/haram'
import { ESC_DOORS } from '../../config/haramEscalators'
import { KULIT, RELUNG, dindingDalam, relungAtas } from '../../config/lantaiAtas'
import { blockedAt } from '../../data/haramObstacles'
import { KEPALA_LA, PETAK_LA, arahMataf, kepalaTiangAtas, pelapisDinding, pilarSudut, relungModul, saluranTeras } from './lantaiAtasGeo'
import { arcade2 } from './modules'

const titik = (g: THREE.BufferGeometry): [number, number, number][] => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]) }
const segitiga = (g: THREE.BufferGeometry) => g.attributes.position.count / 3
const contoh = (g: THREE.BufferGeometry) => { const t = titik(g), out: [number, number, number][] = []; for (let i = 0; i < t.length; i += 3) for (let a = 0; a <= 8; a++) for (let b = 0; a + b <= 8; b++) { const c = 8 - a - b; out.push([0, 1, 2].map((k) => (t[i][k] * a + t[i + 1][k] * b + t[i + 2][k] * c) / 8) as [number, number, number]) } return out }

describe('deret relung di atas teras', () => {
  test('modulnya ringan, pas selebar dan setinggi tingkatnya, dan makin jauh makin sederhana', () => {
    const t = [0, 1, 2].map((l) => relungModul(l as 0 | 1 | 2)); expect(segitiga(t[0])).toBeLessThan(300); expect(segitiga(t[1])).toBeLessThan(segitiga(t[0])); expect(segitiga(t[2])).toBeLessThan(110)
    for (const g of t) { const p = titik(g); expect(Math.max(...p.map((v) => v[0]))).toBeCloseTo(RING.module / 2, 5); expect(Math.min(...p.map((v) => v[0]))).toBeCloseTo(-RING.module / 2, 5); expect(Math.min(...p.map((v) => v[1]))).toBe(0); expect(Math.max(...p.map((v) => v[1])) + UPPER_H).toBeCloseTo(HH.main, 5) }
  })
  test('tiga petak tengah tiap modul terbuka sampai ambangnya, di semua tingkat rincian', () => {
    const w = RING.module / RELUNG.petak
    for (const l of [0, 1, 2] as const) for (const [x, y, z] of contoh(relungModul(l))) { const i = Math.floor((x + RING.module / 2) / w), d = x + RING.module / 2 - (i + 0.5) * w; if (i < 1 || i > 3 || Math.abs(z) > 2) continue; if (Math.abs(d) < w / 2 - RELUNG.pilaster - 0.01) expect(y).toBeGreaterThanOrEqual(RELUNG.buka - 1e-6) }
    expect(RELUNG.buka).toBeGreaterThan(2.8)
  })
  test('muka berkerawang birunya menghadap Mataf, dan letak pilasternya sama dengan gambar', () => {
    expect(arahMataf().every(Boolean)).toBe(true)
    // +z lokal tiap modul menuju Mataf
    for (const m of arcade2()) { const s = RING_SIDES.reduce((b, q) => (distSeg(m.p[0], m.p[2], q.a, q.b) < distSeg(m.p[0], m.p[2], b.a, b.b) ? q : b)); expect(Math.sin(m.ry!) * -s.n[0] + Math.cos(m.ry!) * -s.n[1]).toBeCloseTo(1, 3) }
    for (const { p } of relungAtas.pilaster) expect(distPoly(p[0], p[1], RING_OUTER)).toBeLessThan(0.01)
    expect(relungAtas.pilaster).toHaveLength(arcade2().length * 4); expect(relungAtas.tutup).toHaveLength(arcade2().length * 2)
  })
  test('petak berjendela padat, petak terbuka bisa dilewati', () => {
    let lewat = 0
    for (const s of RING_SIDES) for (let m = 0; m < s.bays; m++) { const at = (i: number) => { const t = ((m + i / RELUNG.petak) * s.len) / s.bays; return [s.a[0] + s.u[0] * t, s.a[1] + s.u[1] * t] as const }; for (const i of [0.5, 4.5]) { const [x, z] = at(i); expect(blockedAt(x, UPPER_H, z)).not.toBeNull() } const [x, z] = at(2.5); if (blockedAt(x, UPPER_H, z) === null) lewat++ }
    // sisi timur berpagar, dan sebagian modul berada di atas lubang tangga atau eskalator
    expect(lewat).toBeGreaterThan(20)
  })
  test('pilar sudut setinggi dindingnya, dan saluran gelap hanya di teras', () => {
    const p = titik(pilarSudut()); expect(Math.min(...p.map((v) => v[1]))).toBeCloseTo(UPPER_H, 5); expect(Math.max(...p.map((v) => v[1]))).toBeLessThanOrEqual(HH.main)
    const s = titik(saluranTeras()); expect(s.length).toBeGreaterThan(300); for (const [x, y, z] of s) { expect(inPoly(x, z, RING_OUTER)).toBe(true); expect(y - UPPER_H).toBeLessThan(0.02) }
  })
})
describe('dinding dalam dan tiang', () => {
  test('pelapisnya ringan, di dalam ruang, dan tidak menembus plafon', () => {
    const g = pelapisDinding(); expect(g.reduce((t, k) => t + segitiga(k), 0)).toBeLessThan(13000); expect(Math.max(...g.map(segitiga))).toBeLessThan(2600)
    for (const k of g) for (const [x, y, z] of titik(k)) { expect(y).toBeGreaterThanOrEqual(UPPER_H - 1e-6); expect(y).toBeLessThanOrEqual(UPPER_H + KULIT.plafon + 1e-6); expect(inPoly(x, z, MAIN_OUTER) || distPoly(x, z, MAIN_OUTER) < 0.7).toBe(true) }
  })
  test('pintu-pintu lantai atas tidak tertutup', () => {
    for (const [x, z] of ESC_DOORS) for (const r of dindingDalam()) if (r.jenis === 'dinding') expect(distSeg(x, z, r.a, r.b)).toBeGreaterThan(1.4)
    expect(dindingDalam().filter((r) => r.jenis === 'gerbang')).toHaveLength(4)
  })
  test('kepala tiang di atas kepala orang, di bawah plafon, dan tidak saling bertemu', () => {
    for (const l of [0, 1, 2] as const) { const p = titik(kepalaTiangAtas(l)), r = Math.max(...p.map((v) => Math.max(Math.abs(v[0]), Math.abs(v[2])))); expect(Math.min(...p.map((v) => v[1]))).toBeGreaterThan(KEPALA_LA.dari - 0.2); expect(Math.max(...p.map((v) => v[1]))).toBeLessThanOrEqual(KULIT.plafon + 1e-6); expect(r).toBeLessThan(1.1) }
    expect(segitiga(kepalaTiangAtas(0))).toBeLessThan(190); expect(segitiga(kepalaTiangAtas(2))).toBeLessThan(70); expect(floor2OldColumns().length).toBeGreaterThan(100)
  })
  test('petak gambar tidak bertumpuk', () => {
    const P = Object.values(PETAK_LA); P.forEach(([x, y, w, h], i) => { expect(x + w).toBeLessThanOrEqual(1024); expect(y + h).toBeLessThanOrEqual(1024); for (const [a, b, c, d] of P.slice(i + 1)) expect(x < a + c && a < x + w && y < b + d && b < y + h).toBe(false) })
  })
})

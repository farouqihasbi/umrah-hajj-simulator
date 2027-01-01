import { expect, test } from 'bun:test'
import * as THREE from 'three'
import { belakangLorong, langitLorong, natSyadzarwan, tiangLorong } from '../render/haram/lorongBawahGeo'
import { HARAM_NAV } from '../data/haramNav'
import { GATE_ROUTES } from '../data/haramCrowd'
import { MATAF_POLY, distPoly, inPoly, type Pt } from './haram'
import { BASEMENT_CEIL, BASEMENT_H, basementColumns, basementWalls, hallHoles, inCorridor } from './lantaiMataf'
import { LORONG_BAWAH, dindingJauh, jamaahLorong, juringDari, juringWanita, petakTepi, rangkaLorong } from './lorongBawah'
import { KAABA_CORNERS } from './world'
import { MATAF_Y } from './turunMataf'

const LUBANG = hallHoles().filter((h) => h !== MATAF_POLY)
const tris = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3
const kotak = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox! }

test('langit-langit: petak dan balok hanya di antara tiang sungguhan di dalam lorong, dan tidak menutup lubang tangga atau lift', () => {
  const { petak, balok } = rangkaLorong(), ada = new Set(basementColumns().map(String))
  expect(petak.length).toBeGreaterThan(250); expect(balok.length).toBeGreaterThan(700)
  for (const q of petak) for (const p of q) expect(ada.has(String(p))).toBe(true)
  for (const [a, b] of balok) { expect(ada.has(String(a)) && ada.has(String(b))).toBe(true); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(9.5) }
  for (const q of [...petak, ...petakTepi()]) for (const [s, t] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.9, 0.9], [0.1, 0.9]]) {
    const x = (q[0][0] * (1 - s) + q[1][0] * s) * (1 - t) + (q[3][0] * (1 - s) + q[2][0] * s) * t, z = (q[0][1] * (1 - s) + q[1][1] * s) * (1 - t) + (q[3][1] * (1 - s) + q[2][1] * s) * t
    expect(LUBANG.some((h) => inPoly(x, z, h))).toBe(false)
  }
  for (const q of petakTepi()) for (const [x, z] of q) expect(inCorridor(x, z)).toBe(true)
})
test('di bawah balok masih lega: paling rendah 3,9 m dari lantai', () => {
  expect(BASEMENT_H - Math.max(LORONG_BAWAH.balok[1], LORONG_BAWAH.anak[1])).toBeGreaterThan(3.9)
  for (const g of langitLorong()) { const b = kotak(g); expect(b.min.y - MATAF_Y).toBeGreaterThan(3.9); expect(b.max.y).toBeLessThanOrEqual(BASEMENT_CEIL + 1e-6) }
})
test('tiang segi delapan: setinggi ruangnya, badannya di dalam jari-jari tabrakan 0,6 m, dan makin ringan dari jauh', () => {
  const [a, b, c] = ([0, 1, 2] as const).map(tiangLorong)
  for (const g of [a, b, c]) { const k = kotak(g); expect(k.min.y).toBeCloseTo(0, 5); expect(k.max.y).toBeCloseTo(BASEMENT_H, 5); for (const n of ['x', 'z'] as const) expect(Math.abs(k.max[n] + k.min[n])).toBeLessThan(1e-3) }
  expect(tris(a)).toBeLessThan(240); expect(tris(b)).toBeLessThan(tris(a)); expect(tris(c)).toBeLessThanOrEqual(48)
  // dari lantai sampai setinggi orang tidak ada yang keluar dari silinder tabrakannya lebih dari 5 cm
  const p = a.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) < 2.2) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThan(0.65)
})
test('dinding belakang menutup seluruh tepi luar lorong di belakang petak dindingnya', () => {
  const W = basementWalls(), D = dindingJauh(); expect(D.length).toBe(W.length)
  D.forEach(([a, b], i) => { const [p, q] = W[i]; for (const [u, v] of [[a, p], [b, q]]) { expect(Math.hypot(u[0] - v[0], u[1] - v[1])).toBeCloseTo(0.3, 5); expect(Math.hypot(...u as Pt)).toBeGreaterThan(Math.hypot(...v as Pt) - 0.31) } })
  const k = kotak(belakangLorong()); expect(k.min.y).toBeCloseTo(MATAF_Y, 5); expect(k.max.y).toBeCloseTo(BASEMENT_CEIL, 5)
})
test('jamaah di lorong: menghadap Ka\'bah, tidak bertumpuk, tidak di tiang, tangga, lift, atau jalan menuju Mataf, dan sejuring sesama pria atau sesama wanita', () => {
  const J = jamaahLorong(90), cols = basementColumns(), id = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
  expect(J.length).toBe(90); expect(J.some((o) => o.wanita) && J.some((o) => !o.wanita)).toBe(true); expect(jamaahLorong(16)).toEqual(J.slice(0, 16))
  const ruas = (x: number, z: number, a: Pt, b: Pt) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
  // hanya ruas graf dan jalur pengunjung yang berada di lantai Mataf
  const jalan: [Pt, Pt][] = HARAM_NAV.edges.flatMap((e): [Pt, Pt][] => { const a = id.get(e.a)!, b = id.get(e.b)!; return a.floor === 4 || b.floor === 4 ? [[a.pos as Pt, b.pos as Pt]] : [] })
  for (const r of GATE_ROUTES) r.pts.forEach((p, i) => { if (i && r.ys[i] < -1) jalan.push([r.pts[i - 1], p]) })
  J.forEach((o, i) => {
    expect(inCorridor(o.x, o.z)).toBe(true); expect(distPoly(o.x, o.z, MATAF_POLY)).toBeGreaterThanOrEqual(4)
    expect(Math.sin(o.ry) * -o.x + Math.cos(o.ry) * -o.z).toBeCloseTo(Math.hypot(o.x, o.z), 6)
    for (const [a, b] of cols) expect(Math.hypot(a - o.x, b - o.z)).toBeGreaterThanOrEqual(1.25)
    for (const q of J.slice(i + 1)) expect(Math.hypot(q.x - o.x, q.z - o.z)).toBeGreaterThanOrEqual(0.95)
    expect([o.x.toFixed(1), o.z.toFixed(1), Math.min(...jalan.map(([a, b]) => ruas(o.x, o.z, a, b))) > 1]).toEqual([o.x.toFixed(1), o.z.toFixed(1), true])
  })
  for (const o of J) expect(o.wanita).toBe(juringWanita(juringDari(o.x, o.z)))
})
test('nat syadzarwan menempel di tiga sisi Ka\'bah, tidak di sisi Hijr dan tidak di bawah pintu', () => {
  const b = kotak(natSyadzarwan()), x = Math.max(...KAABA_CORNERS.map((c) => c[0])), z = Math.max(...KAABA_CORNERS.map((c) => c[1]))
  expect(b.max.x).toBeLessThan(x + 0.6); expect(b.max.z).toBeLessThan(z + 0.6); expect(b.max.y).toBeLessThan(0.45)
  const p = natSyadzarwan().getAttribute('position'); for (let i = 0; i < p.count; i++) { if (p.getX(i) > 5.4) expect(p.getZ(i) < 1.45 || p.getZ(i) > 4.5).toBe(true); expect(p.getZ(i)).toBeGreaterThan(-5.9) }
})

test('tiang: di setiap tingkat rincian, balok penumpunya mulai di bawah balok langit-langit, jadi kepalanya tidak terpotong balok bila dilihat dari jauh', () => {
  for (const l of [0, 1, 2] as const) {
    const p = tiangLorong(l).getAttribute('position'), lebar: number[] = []
    for (let i = 0; i < p.count; i++) if (Math.min(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) > 0.69) lebar.push(p.getY(i))
    expect(Math.min(...lebar)).toBeLessThan(BASEMENT_H - LORONG_BAWAH.balok[1])
  }
})

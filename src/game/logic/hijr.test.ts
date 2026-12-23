import { describe, expect, test } from 'bun:test'
import { HIJR, KAABA, START_ANGLE, kaabaToWorld } from '../config/world'
import { inKaabaOrHijr } from '../data/haramCrowd'
import { HIJR_A, HIJR_B, hijrWall, insideHijr } from './hijr'
import { newTawaf, stepTawaf, type TawafEvent, type TawafState } from './tawaf'

const cfg = { startAngle: START_ANGLE, inner: 8.5, outer: 60, inHijr: insideHijr }
/** jalan lurus antartitik lokal Ka'bah dengan langkah 10 cm */
function walk(s: TawafState, pts: [number, number][]): { s: TawafState; ev: TawafEvent[] } {
  const ev: TawafEvent[] = []
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)
    for (let k = 0; k <= n; k++) {
      const r = stepTawaf(s, ...kaabaToWorld(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n), 0.03, cfg)
      s = r.state; if (r.event && r.event !== 'checkpoint') ev.push(r.event)
    }
  }
  return { s, ev }
}
// satu putaran berlawanan arah jarum jam mulai sejajar Hajar Aswad (sudut +x,+z): sisi pintu, lalu sisi Hijr (-z), sisi barat daya, sisi tenggara
const S: [number, number] = [9 * (KAABA.sizeX / KAABA.sizeZ), 9]
const GAP = -(KAABA.sizeZ / 2 + HIJR.gap / 2)
const LUAR: [number, number][] = [S, [9, 0], [9, -10], [0, -18], [-9, -10], [-9, 0], [-9, 9], [0, 9], S]
const TEMBUS: [number, number][] = [S, [9, 0], [9, GAP], [0, GAP - 2], [-9, GAP], [-9, 0], [-9, 9], [0, 9], S]
const lanjut = (p: [number, number][]): [number, number][] => [...p, [9, 6]]

describe('Hijir Ismail', () => {
  test('bagian dalam dikenali, bagian luar dinding dan Ka\'bah tidak', () => {
    expect(insideHijr(...kaabaToWorld(0, GAP))).toBe(true)
    expect(insideHijr(...kaabaToWorld(0, -(KAABA.sizeZ / 2 + HIJR.depth - 0.5)))).toBe(true)
    expect(insideHijr(...kaabaToWorld(0, -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness + 0.3)))).toBe(false)
    expect(insideHijr(...kaabaToWorld(0, 0))).toBe(false)
    expect(insideHijr(...kaabaToWorld(HIJR.halfWidth + 1, GAP))).toBe(false)
    // semua titik di dalam Hijr juga termasuk area yang dihindari kerumunan
    for (let x = -8; x <= 8; x += 0.5) for (let z = -18; z <= 0; z += 0.5) { const p = kaabaToWorld(x, z); if (insideHijr(...p)) expect(inKaabaOrHijr(...p)).toBe(true) }
  })
  test('dinding tabrakan mengikuti lengkungan tanpa lubang, dan menyisakan celah di kedua ujung', () => {
    const w = hijrWall()
    for (const g of w) {
      const e = (g.x / HIJR_A) ** 2 + ((-g.z - KAABA.sizeZ / 2 - HIJR.gap) / HIJR_B) ** 2
      expect(e).toBeGreaterThan(0.96); expect(e).toBeLessThanOrEqual(1.0001)
      expect(-g.z - KAABA.sizeZ / 2).toBeGreaterThanOrEqual(HIJR.gap - 1e-9)
    }
    const end = (g: (typeof w)[number], s: number) => [g.x + s * g.half * Math.cos(g.ry), g.z - s * g.half * Math.sin(g.ry)]
    for (let i = 1; i < w.length; i++) { const [a, b] = [end(w[i - 1], 1), end(w[i], -1)]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1e-6) }
  })
})

describe('tawaf dan Hijir Ismail', () => {
  test('putaran di luar dinding dihitung', () => {
    const { s, ev } = walk(newTawaf(), lanjut(LUAR))
    expect(s.laps).toBe(1); expect(ev).toEqual(['lap'])
  })
  test('putaran yang memotong lewat dalam Hijir tidak dihitung, putaran berikutnya kembali normal', () => {
    let r = walk(newTawaf(), lanjut(TEMBUS))
    expect(r.ev).toEqual(['hijr', 'cut', 'void']); expect(r.s.laps).toBe(0); expect(r.s.cutAt).toBeNull()
    r = walk(r.s, [[9, 6], ...lanjut(LUAR).slice(1)])
    expect(r.s.laps).toBe(1)
  })
  test('tujuh putaran yang semuanya menembus Hijir tidak menyelesaikan tawaf', () => {
    let s = newTawaf()
    for (let i = 0; i < 7; i++) s = walk(s, i ? [[9, 6], ...lanjut(TEMBUS).slice(1)] : lanjut(TEMBUS)).s
    expect(s.laps).toBe(0); expect(s.done).toBe(false)
  })
  test('masuk lalu keluar lewat celah yang sama tidak membatalkan putaran', () => {
    const { s, ev } = walk(newTawaf(), [S, [9, 0], [9, GAP], [3.5, GAP], [9, GAP], ...LUAR.slice(2), [9, 6]])
    expect(ev).toEqual(['hijr', 'lap']); expect(s.laps).toBe(1)
  })
  test('yang terlanjur menembus boleh mundur lewat jalan tadi lalu memutar di luar', () => {
    const { s, ev } = walk(newTawaf(), [S, [9, 0], [9, GAP], [0, GAP - 2], [-9, GAP], [0, GAP - 2], [9, GAP], [9, -2], ...LUAR.slice(2), [9, 6]])
    expect(ev.filter((e) => e === 'lap' || e === 'void')).toEqual(['lap']); expect(s.laps).toBe(1)
  })
  test('simpanan lama tanpa field Hijr tetap bisa dilanjutkan', () => {
    const { hijrAt, cutAt, ...old } = newTawaf(); void hijrAt; void cutAt
    expect(walk(old, lanjut(LUAR)).s.laps).toBe(1)
    expect(walk(old, lanjut(TEMBUS)).s.laps).toBe(0)
  })
})

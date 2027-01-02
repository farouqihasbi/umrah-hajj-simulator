import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GATES } from '../../config/haram'
import { BADAN_GERBANG, GERBANG_TIGA, gateFrame, gatePoint, gateSpec } from '../../config/haramGates'
import { MENARA } from '../../config/menaraHaram'
import { blockedAt } from '../../data/haramObstacles'

/** ukiran gerbang besar dari tools/rhino/ukiran_gerbang.py: isi berkasnya dan kecocokan ukurannya dengan gerbang di permainan */
const RH = join(import.meta.dir, '../../../../tools/rhino'), BAGIAN = ['kepala', 'cuping', 'roset', 'tudung', 'konsol', 'gulung', 'daun', 'jendela'] as const
interface Lembar { n: string; us: number[]; vs: number[]; p: number[] }
const baca = (n: string) => JSON.parse(readFileSync(join(RH, 'out', `ukir_gb_${n}.json`), 'utf8')) as { ukuran: Record<string, number | number[]>; lod: Lembar[][] }
const tris = (l: Lembar[]) => l.reduce((a, q) => a + (q.us.length - 1) * (q.vs.length - 1) * 2, 0)

test('tiap bagian punya berkas Rhino dan kisi lengkap; tingkat 1 lebih ringan daripada tingkat 0', () => {
  for (const n of BAGIAN) {
    const q = baca(n); expect(existsSync(join(RH, 'out', `ukir_gb_${n}.3dm`)), n).toBe(true)
    for (const l of q.lod) for (const s of l) { expect(s.p.length, `${n} ${s.n}`).toBe(s.us.length * s.vs.length * 3); expect(s.p.every(Number.isFinite), `${n} ${s.n}`).toBe(true) }
    expect(tris(q.lod[1]), n).toBeLessThan(tris(q.lod[0])); expect(tris(q.lod[1]), n).toBeGreaterThan(0)
  }
})
test('ukurannya pas: kepala tiang selebar tiangnya, jendela muat di antara sumbu tiang, dan relung sebanyak empat belas', () => {
  const k = baca('kepala').ukuran, j = baca('jendela').ukuran, t = baca('tudung').ukuran
  expect(k.kaki as number).toBeLessThan(GERBANG_TIGA.alas); expect(k.papan as number).toBeLessThanOrEqual(GERBANG_TIGA.tiang - GERBANG_TIGA.pintu + 0.01); expect(j.half as number).toBeLessThan(GERBANG_TIGA.tiang); expect((2 * BADAN_GERBANG.tepi) / 14).toBeGreaterThan(2 * (t.half as number))
})
test('pilar dan badan bawah menara di kedua sisi gerbang padat, pelataran di depannya lapang, dan tidak menabrak menaranya', () => {
  for (const g of GATES.filter((q) => gateSpec(q).tiga)) {
    const f = gateFrame(g), di = (x: number, z: number) => { const p = gatePoint(f, x, z); return blockedAt(p[0], 0, p[1]) }
    for (const s of [-1, 1]) { expect(di(s * 10.4, 3.2), g.id).not.toBeNull(); expect(di(s * 8.1, 2.5), g.id).not.toBeNull(); expect(di(s * 14, 2), g.id).not.toBeNull(); for (const x of [1, 5, 9, 12]) expect(di(s * x, 4.6), `${g.id} ${s * x}`).toBeNull() }
    for (const m of MENARA) { const dx = m.x - f.x, dz = m.z - f.z; if (Math.hypot(dx, dz) < 25) expect(dx * Math.sin(f.ry) + dz * Math.cos(f.ry) + m.w / 2, g.id).toBeLessThan(BADAN_GERBANG.mukaSayap) }
  }
})

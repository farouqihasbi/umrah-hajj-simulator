import { describe, expect, test } from 'bun:test'
import { inCityBuilding } from './abraj'
import { UPPER_H } from './fahd'
import { GATES, MAIN_OUTER, distPoly, inPoly } from './haram'
import { ESC, PENDEK_DOOR } from './haramEscalators'
import { gateFrame, gatePoint, gateSpec } from './haramGates'
import { JALUR, JALUR_SUMBU, jalurHeight, tiangJalur } from './jalurAjyad'
import { PENDEK, PENDEK_LANTAI, RUAS_MULUT, diPendek, mulutPendek, pendekHeight, pendekNav, sumbuDi, zJalur } from './jembatanPendek'
import { layangHeight } from './rampSyubaikah'
import { HARAM_NAV, NAV_PLACES } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'
import { findPath } from '../logic/navgraph'
import { bentukPendek } from '../render/haram/JembatanPendek'
import { bentukJalur } from '../render/haram/JalurAjyad'

const L = zJalur(0, -JALUR.jalan / 2)
describe('Jembatan pendek jalur Ajyad', () => {
  test('tegak lurus dinding, di luar masjid dan hotel, di samping bangunan Gerbang Ajyad (5)', () => {
    expect(Math.hypot(PENDEK_DOOR[0] - PENDEK.at[0], PENDEK_DOOR[1] - PENDEK.at[1])).toBeLessThan(0.05); expect(ESC.door * 2).toBeLessThan(PENDEK.jalan)
    // dinding di kiri-kanan pintunya satu garis dengan sumbu x lokal
    for (const x of [-3, 3]) expect(distPoly(...diPendek(x, 0), MAIN_OUTER)).toBeLessThan(0.05)
    expect(L).toBeGreaterThan(10); expect(L).toBeLessThan(15)
    for (const [x, z] of PENDEK_LANTAI.filter((p) => distPoly(...p, MAIN_OUTER) > 0.1)) { expect(inPoly(x, z, MAIN_OUTER)).toBe(false); expect(inCityBuilding(x, z)).toBe(false) }
    const g = GATES.find((q) => q.id === 'ajyad5')!, s = gateSpec(g), f = gateFrame(g); for (const k of [-1, 1]) for (const d of [0, s.front]) { const p = gatePoint(f, k * (s.half + s.pier), d); expect(Math.hypot(p[0] - diPendek(-PENDEK.lebar / 2, d)[0], p[1] - diPendek(-PENDEK.lebar / 2, d)[1])).toBeGreaterThan(0.8) }
  })
  test('mulutnya seluruhnya di satu ruas jalur, dan sisi gerbangnya melebar lebih banyak', () => {
    const a = JALUR_SUMBU[RUAS_MULUT], b = JALUR_SUMBU[RUAS_MULUT + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = mulutPendek().map(sumbuDi).map((p) => Math.hypot(p[0] - a[0], p[1] - a[1]))
    expect(t[0]).toBeGreaterThan(5); expect(t[1]).toBeGreaterThan(t[0] + PENDEK.jalan); expect(t[1]).toBeLessThan(len - 2); expect(PENDEK.serong[-1]).toBeGreaterThan(PENDEK.serong[1])
  })
  test('orang berjalan dari jalur sampai ke dalam ruang salat tanpa tersangkut; kedua tepinya dinding', () => {
    for (let z = -6; z <= zJalur(0, 0); z += 0.25) for (const x of [-1, 0, 1]) { const p = diPendek(x, z); expect(blockedAt(p[0], UPPER_H, p[1]), `${x},${z}`).toBeNull() }
    for (let z = 0.5; z < L - 3; z += 0.5) for (const s of [-1, 1]) { const p = diPendek(s * (PENDEK.jalan / 2 - 0.3), z), q = diPendek(s * (PENDEK.lebar / 2 + 0.2), z); expect(blockedAt(p[0], UPPER_H, p[1])).toBe('dinding tepi jembatan'); expect(layangHeight(...q)).toBeNull() }
    // permukaannya sambung dengan jalur, dan jalurnya sendiri tetap berdinding di luar mulut
    for (let z = 0; z < L + 4; z += 0.1) expect(layangHeight(...diPendek(0, z))).toBe(UPPER_H)
    for (const x of [-8, 8]) { const p = diPendek(x, zJalur(x, -JALUR.jalan / 2 + 0.3)); expect(jalurHeight(...p)).toBe(UPPER_H); expect(blockedAt(p[0], UPPER_H, p[1])).toBe('dinding tepi jembatan') }
    expect(pendekHeight(...diPendek(0, -3))).toBeNull()
  })
  test('pelataran di bawahnya tetap terbuka, tanpa tiang baru (titik kereta listrik Pintu 5 kini terlindung di bawahnya)', () => {
    for (let z = 4; z < L - 1; z += 0.5) for (const x of [-2, 0, 2]) { const p = diPendek(x, z); if (tiangJalur().every((t) => Math.hypot(t.p[0] - p[0], t.p[1] - p[1]) > 1)) expect([null, 'sekat, kursi atau kereta layanan'], `${x},${z}`).toContain(blockedAt(p[0], 0, p[1])) }
  })
  test('rute dari jalur ke ruang salat lantai atas lewat sini; jalan ke Pintu 3 tetap ada', () => {
    const p = findPath(HARAM_NAV, 'jalur_kaki', 'ajyad_ruang')!; expect(p).toContain('pendek_mulut'); expect(p).toContain('pendek_pintu')
    expect(findPath(HARAM_NAV, 'jalur_kaki', 'g_ajyad3')).toContain('jalur_cabang'); expect(NAV_PLACES.some((q) => q.id === 'pendek_pintu')).toBe(true)
    const k = pendekNav(); expect(jalurHeight(...k.mulut)).toBe(UPPER_H); expect(inPoly(...k.pintu, MAIN_OUTER)).toBe(true)
  })
  test('geometrinya sah dan hemat, dan dinding jalur terbuka hanya di mulutnya', () => {
    let n = 0; for (const q of Object.values(bentukPendek())) { expect(Array.from(q.attributes.position.array).every(Number.isFinite)).toBe(true); n += q.attributes.position.count / 3 }
    expect(n).toBeLessThan(400)
    // tidak ada puncak segitiga dinding jalur di depan pintu; di luar mulut dindingnya masih ada
    const v = bentukJalur().tepi.attributes.position, diMulut = Array.from({ length: v.count }, (_, i) => [v.getX(i), v.getZ(i)] as [number, number]).filter((q) => pendekHeight(...q, 0.5) !== null)
    expect(diMulut).toEqual([])
  })
})

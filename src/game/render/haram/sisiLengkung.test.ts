import { expect, test } from 'bun:test'
import { UPPER_H } from '../../config/fahd'
import { GATES, HH, MAIN_OUTER, distPoly, distSeg, type Pt } from '../../config/haram'
import { ESC, ESC_DOORS } from '../../config/haramEscalators'
import { BATU, PINTU_ATAS, ambangBatu, dindingLuar, gateFrame, gatePoint, gateSpec, padatBatu, petakBatu, pintuSamping, rentangBatu } from '../../config/haramGates'
import { PENDEK, diPendek } from '../../config/jembatanPendek'
import { PINTU_G1 } from '../../config/tanggaGerbang1'
import { blockedAt } from '../../data/haramObstacles'
import { FS_W, MELAR, SL_MODULES, batuMuda, dindingUtama, gerbangBatuMods, isiRuas } from './fasadModules'
import type { Tingkat } from './kumpul'
import { LEMBAR_SL, LUBANG_JEMBATAN, NAMA_SL, SATUAN_SL, SL, SL_W, ULANG_SL, JALUR_SL, bentukSisi, pintuPetak, type SlName } from './sisiLengkungGeo'

const batu = GATES.filter((g) => gateSpec(g).batu)
const kotak = (n: SlName, r: Tingkat) => { const g = bentukSisi(n, r); g.computeBoundingBox(); return { b: g.boundingBox!, t: g.getAttribute('position').count / 3 } }
const segitiga = (n: SlName, r: Tingkat) => { const p = bentukSisi(n, r).getAttribute('position'), v = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)] as const; return Array.from({ length: p.count / 3 }, (_, i) => [v(3 * i), v(3 * i + 1), v(3 * i + 2)]) }

test('bentuk: setinggi dan selebar ukurannya, muat di bola pembungkusnya, dan ringan dari jauh', () => {
  for (const n of NAMA_SL) {
    const lebar = n in SL_W ? SL_W[n as keyof typeof SL_W] : n === 'sl_tepi' ? BATU.tepi : BATU.jarak, t = ([0, 1, 2] as Tingkat[]).map((r) => {
      const { b, t } = kotak(n, r), m = SL_MODULES[n]; expect(b.max.x, n).toBeCloseTo(lebar / 2, 3); expect(b.min.x, n).toBeCloseTo(-lebar / 2, 3); expect(b.min.y, n).toBeCloseTo(0, 5); expect(b.max.y, n).toBeCloseTo(n in SL_W ? HH.main : BATU.h, 5)
      expect(Math.hypot(b.max.x, Math.max(b.max.y - m.cy, m.cy), b.max.z), n).toBeLessThanOrEqual(m.r + 1); return t
    })
    expect(t[0], n).toBeLessThanOrEqual(1800); expect(t[1], n).toBeLessThanOrEqual(500); expect(t[2], n).toBeLessThanOrEqual(130); expect(t[1]).toBeLessThanOrEqual(t[0]); expect(t[2]).toBeLessThan(t[1])
  }
})
test('lembar gambar: jalur dan gambar satuan tidak bertumpuk dan tidak keluar dari lembarnya', () => {
  const S = Object.values(SATUAN_SL), dasar = Object.keys(ULANG_SL).length * JALUR_SL
  S.forEach(([x, y, w, h], i) => { expect(y).toBeGreaterThanOrEqual(dasar); expect(x + w).toBeLessThanOrEqual(LEMBAR_SL[0]); expect(y + h).toBeLessThanOrEqual(LEMBAR_SL[1]); for (const [a, b, c, d] of S.slice(i + 1)) expect(x < a + c && a < x + w && y < b + d && b < y + h).toBe(false) })
})
test('semua permukaan yang menghadap ke luar tetap di depan dinding polos di garis dinding', () => {
  // dinding polos Building.tsx berada di z = 0: muka yang menghadap ke luar tidak boleh di belakangnya, kecuali sisi atas pintu
  for (const n of NAMA_SL) for (const r of [0, 1, 2] as Tingkat[]) for (const [a, b, c] of segitiga(n, r)) { const hadap = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (hadap > 1e-6 && a[2] === b[2] && b[2] === c[2]) expect(a[2], `${n} ${r}`).toBeGreaterThan(0.02) }
})
test('pintu di balik lengkung tidak tertutup batu, sama dengan lubang di dinding bangunan', () => {
  for (const [n, sisi] of [['sl_kiri', -1], ['sl_tengah', 0], ['sl_kanan', 1]] as const) {
    const [c, h] = pintuPetak(sisi); expect(c).toBeCloseTo(sisi ? pintuSamping(batu.find((g) => petakBatu(g).includes(sisi))!).find((x) => Math.sign(x) === sisi)! - sisi * BATU.jarak : 0, 6); expect(Math.abs(c) + h).toBeLessThan(BATU.jamba)
    // tidak ada bidang datar yang menutup tengah, atau tepi bukaannya setinggi orang
    for (const r of [0, 1, 2] as Tingkat[]) for (const x of [c - h + 0.2, c, c + h - 0.2]) for (const y of [0.4, 2, 4.8]) for (const [p, q, s] of segitiga(n, r)) {
      const d = (u: readonly number[], v: readonly number[]) => (v[0] - u[0]) * (y - u[1]) - (v[1] - u[1]) * (x - u[0]), t = [d(p, q), d(q, s), d(s, p)]; expect(t.every((k) => k > 1e-9) || t.every((k) => k < -1e-9), `${n} ${r} ${x} ${y}`).toBe(false)
    }
  }
})
test('tiga gerbang batu: Ajyad dua lengkung, dua lainnya tiga; tiap pilarnya padat dan semua pintunya bisa dilewati', () => {
  expect(batu.map((g) => [g.id, petakBatu(g).length])).toEqual([['ajyad5', 2], ['hudaybiyah', 3], ['quds', 3]])
  for (const g of batu) {
    const f = gateFrame(g), at = (x: number, z: number) => { const p = gatePoint(f, x, z); return blockedAt(p[0], 0, p[1]) }; expect(distPoly(f.x, f.z, MAIN_OUTER)).toBeLessThan(0.01)
    for (const [x, z] of padatBatu(g)) expect(at(x, z), g.id).toBe('portal gerbang')
    for (const [c, h] of [[0, BATU.pintu], ...pintuSamping(g).map((x) => [x, BATU.samping])]) for (const x of [c - h + 0.9, c, c + h - 0.9]) for (let z = -3; z <= BATU.maju + 1.5; z += 0.25) expect(at(x, z), `${g.id} ${x} ${z}`).toBeNull()
    // dinding di antara pintu tengah dan pintu samping tertutup
    for (const x of pintuSamping(g)) expect(at((BATU.pintu + Math.abs(x) - BATU.samping) / 2 * Math.sign(x), 0)).not.toBeNull()
  }
  expect(ambangBatu()).toHaveLength(8); for (const [a, b] of ambangBatu()) for (const [p, q] of dindingLuar()) expect(distSeg((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, p, q)).toBeGreaterThan(BATU.samping - 0.05)
})
test('dinding sisi melengkung dari batu kelabu muda, sayap Raja Fahd tetap batu biru, dan muka lengkungnya tidak tertutup petak lain', () => {
  const all = dindingUtama(), sl = all.filter((m) => m.m.startsWith('sl_')); expect(sl.length).toBeGreaterThan(50)
  for (const m of all.filter((q) => !q.m.endsWith('_lajur'))) { const i = MAIN_OUTER.findIndex((a, k) => distSeg(m.p[0], m.p[2], a, MAIN_OUTER[(k + 1) % MAIN_OUTER.length]) < 0.05); expect(m.m.startsWith('sl_')).toBe(i < 9 || i > 18) }
  expect(batuMuda([MAIN_OUTER[6], MAIN_OUTER[7]])).toBe(true); expect(batuMuda([MAIN_OUTER[12], MAIN_OUTER[13]])).toBe(false)
  for (const g of batu) { const r = rentangBatu(g); for (const m of sl) for (const k of [-1, 1]) { const w = (FS_W[m.m] * m.s![0]) / 2, x = m.p[0] + k * Math.cos(m.ry!) * w, z = m.p[2] - k * Math.sin(m.ry!) * w; if (!m.m.endsWith('_lajur')) expect(Math.hypot(x - r.at[0], z - r.at[1]), g.id).toBeGreaterThan(r.half - 0.01) } }
  // di balik pintu tangga luar Gerbang 1 dindingnya batu polos
  for (const m of sl.filter((q) => q.m.startsWith('sl_jendela'))) expect(Math.hypot(m.p[0] - PINTU_G1.at[0], m.p[2] - PINTU_G1.at[1])).toBeGreaterThan((FS_W[m.m] * m.s![0]) / 2 + PINTU_G1.w / 2)
  const mods = gerbangBatuMods(); expect([mods.sl_kiri.length, mods.sl_tengah.length, mods.sl_kanan.length, mods.sl_tepi.length]).toEqual([3, 3, 2, 6])
  // sisa di bawah 2 cm di tiap ujung dibiarkan: di belakangnya dinding polos
  for (let len = 0.05; len < 70; len += 0.41) { const l = isiRuas(len, 'sl'); expect(Math.abs(l.reduce((n, [, w]) => n + w, 0) - len)).toBeLessThan(0.041); for (const [m, w] of l) { expect(m.startsWith('sl_')).toBe(true); if (m !== 'sl_lajur') { expect(w / FS_W[m]).toBeLessThanOrEqual(MELAR + 1e-9); expect(w / FS_W[m]).toBeGreaterThan(0.93) } } }
})
test('pintu lantai atas di sisi melengkung: jembatan ke Perluasan, jembatan pendek dan Bab Ajyad tetap terbuka', () => {
  const J = dindingUtama().filter((m) => m.m === 'sl_jembatan'), dekat = (p: Pt) => Math.min(...J.map((m) => Math.hypot(m.p[0] - p[0], m.p[2] - p[1]))); expect(J).toHaveLength(4); expect(ESC_DOORS.filter((p) => dekat(p) < 0.02)).toHaveLength(4)
  expect(LUBANG_JEMBATAN[0]).toBeLessThan(UPPER_H - 0.5); expect(LUBANG_JEMBATAN[1]).toBeGreaterThan(UPPER_H + ESC.doorH + 0.5); expect(PINTU_ATAS.h + UPPER_H + 1.05).toBeLessThan(SL.geo[0] + 1e-9)
  // muka lengkung Gerbang Ajyad berhenti sebelum jembatan pendek
  const g = batu.find((q) => q.id === 'ajyad5')!, r = rentangBatu(g), p = diPendek(-PENDEK.lebar / 2 - PENDEK.serong[-1], 0); expect(Math.hypot(p[0] - r.at[0], p[1] - r.at[1])).toBeGreaterThan(r.half + 0.8)
})

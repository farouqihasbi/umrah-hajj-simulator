import { expect, test } from 'bun:test'
import { HOTELS_NEAR } from '../../config/abraj'
import { KA_EXT, inPoly } from '../../config/haram'
import { BELOKAN, BLOK, DINDING_TENGAH, GEDUNG, HALAMAN, JEMBATAN, KIPAS, MENARA_UTARA, POROS, SAYAP, TANGGA_UTARA, TEPI_UTARA, UNDAK, bagianKipas, batasKipas, inKompleksUtara, padatUtara, pilarJembatan, susunanBaris, undakR, undakY } from '../../config/kompleksUtara'
import { LAJUR_R } from '../../config/pelataranUtara'
import { KA_ESC, KA_Y, kutub, terhadap } from '../../config/perluasanDasar'
import { HARAM_NAV } from '../../data/haramNav'
import { blockedAt } from '../../data/haramObstacles'
import { utaraTampak } from './KompleksUtara'
import { bagianUtara } from './kompleksUtaraGeo'

const bagian = bagianUtara(), jarak = (p: { x: number; z: number; ry: number; hw: number; hd: number }, x: number, z: number) => { const dx = x - p.x, dz = z - p.z; return Math.max(Math.abs(dx * Math.cos(p.ry) - dz * Math.sin(p.ry)) - p.hw, Math.abs(dx * Math.sin(p.ry) + dz * Math.cos(p.ry)) - p.hd) }

test('jembatan cocok dengan peta: letak, bawah terbuka 9,5 m, tinggi 25 m, dan segaris dengan eskalator perluasan', () => {
  // way OSM lewat Overture 2026-12-16: [r0, r1, sudut terkecil, sudut terbesar]
  const peta = [[392, 499, -36.5, -33.8], [392, 496, -16.5, -13.7], [392, 502, 13.6, 16.4]]
  for (const [r0, r1, a0, a1] of peta) { const a = POROS.reduce((p, q) => (Math.abs(q - (a0 + a1) / 2) < Math.abs(p - (a0 + a1) / 2) ? q : p)); expect(Math.abs(a - (a0 + a1) / 2)).toBeLessThan(0.3); expect(Math.abs(JEMBATAN.r0 - r0)).toBeLessThan(1); expect(Math.abs(JEMBATAN.r1 - r1)).toBeLessThan(6); expect(Math.abs(((a1 - a0) * Math.PI * r0) / 180 - JEMBATAN.half * 2)).toBeLessThan(1) }
  expect(JEMBATAN.bawah).toBe(9.5); expect(JEMBATAN.atas).toBe(25)
  for (const a of POROS) expect(Math.min(...KA_ESC.map((e) => Math.abs(e.a - a)))).toBeLessThan(0.3)
})
test('undakan naik teratur, makin ke belakang makin tinggi, dan kipas berada di antara gedung layanan', () => {
  for (let j = 1; j < UNDAK.n; j++) { expect(undakR(j)).toBeGreaterThan(undakR(j - 1)); expect(undakY(j) - undakY(j - 1)).toBeCloseTo(UNDAK.naik) }
  expect(undakR(UNDAK.n - 1)).toBeLessThan(TEPI_UTARA.r0); expect(undakY(UNDAK.n - 1)).toBeLessThan(GEDUNG.h); expect(GEDUNG.h).toBeLessThan(TEPI_UTARA.h)
  for (const k of KIPAS) for (const r of [UNDAK.r0, 600, TEPI_UTARA.r1]) { const [a, b] = batasKipas(k, r); expect(a).toBeGreaterThan(k.a0); expect(b).toBeLessThan(k.a1); for (const t of k.tangga) { expect(t).toBeGreaterThan(a + 0.4); expect(t).toBeLessThan(b - 0.4) } }
})
test('pilar jembatan berdiri di luar gedung perluasan, dan semua jalan di peta bebas darinya', () => {
  const P = pilarJembatan(), at = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])); expect(P.length).toBeGreaterThan(70)
  for (const p of P) expect(inPoly(p.x, p.z, KA_EXT)).toBe(false)
  for (const e of HARAM_NAV.edges) { const a = at.get(e.a)!, b = at.get(e.b)!; if (a.floor !== 0 || b.floor !== 0) continue; for (let t = 0; t <= 1; t += 0.05) { const x = a.pos[0] + (b.pos[0] - a.pos[0]) * t, z = a.pos[1] + (b.pos[1] - a.pos[1]) * t; if (Math.hypot(x, z) < 380 || z > 0) continue; for (const p of padatUtara()) expect(jarak(p, x, z), `${e.a}-${e.b}`).toBeGreaterThan(0.8) } }
})
test('di bawah jembatan bisa dilewati; pilar, gedung, teras dan kaki tangga tidak bisa ditembus', () => {
  const buka = (r: number, a: number, s = 0) => blockedAt(kutub(r, a, s)[0], 0, kutub(r, a, s)[1])
  for (const a of [-15.1, 15.1]) for (const s of [-20, -5, 0, 5, 20]) expect(buka(LAJUR_R, a, s), `${a} ${s}`).toBeNull()
  for (const a of [-15.1, 15.1]) expect(buka(505, a)).toBe('kompleks utara')
  for (const a of [0, 8, 20]) expect(buka(505, a)).toBe('kompleks utara')
  expect(buka(TANGGA_UTARA.r0 + 3, 3.1)).toBe('kompleks utara'); expect(buka(470, 3.1)).toBeNull()
  // celah antarkotak dinding teras
  for (let a = -33; a < 33; a += 0.1) expect(padatUtara().some((p) => jarak(p, ...kutub(UNDAK.r0 + 2.5, a)) < 0.35), `${a}`).toBe(true)
})
test('gedung sementara dari peta kota di dalam kawasan ini tidak lagi digambar', () => {
  for (const b of HOTELS_NEAR) for (const [x, z] of b.p) expect(inKompleksUtara(x, z)).toBe(false)
  expect(inKompleksUtara(...kutub(450, 0))).toBe(true); expect(inKompleksUtara(...kutub(300, 0))).toBe(false); expect(inKompleksUtara(0, 450)).toBe(false)
})
test('bentuknya di dalam kawasannya, berdiri di tanah, dan ringan', () => {
  expect(bagian).toHaveLength(11); let tri = 0
  for (const b of bagian) for (const q of [b.badan, b.kaca]) {
    tri += q.pos.length / 9
    for (let i = 0; i < q.pos.length; i += 3) { const x = q.pos[i], y = q.pos[i + 1], z = q.pos[i + 2]; if (!Number.isFinite(x + y + z)) throw new Error('titik rusak'); if (y < -0.01 || y > 60) throw new Error(`tinggi ${y}`); const { r } = terhadap(0, x, z); if (r < 280 || Math.hypot(x, z) > 700) throw new Error(`di luar kawasan ${x},${z}`) }
  }
  expect(tri).toBeLessThan(105000)
  // versi hemat untuk kualitas rendah: paling banyak separuhnya, dan tidak memengaruhi bentuk lengkapnya
  const hemat = bagianUtara(true).reduce((s, q) => s + (q.badan.pos.length + q.kaca.pos.length) / 9, 0); expect(hemat).toBeLessThan(tri / 2)
  expect(bagianUtara().reduce((s, q) => s + (q.badan.pos.length + q.kaca.pos.length) / 9, 0)).toBe(tri)
  expect(KA_Y.top).toBeGreaterThan(JEMBATAN.bubung)
})
test('disembunyikan hanya dari tempat yang tertutup gedung lain', () => {
  expect(utaraTampak(...([kutub(430, 0)[0], 0, kutub(430, 0)[1]] as [number, number, number]))).toBe(true); expect(utaraTampak(-300, 0, -20)).toBe(true); expect(utaraTampak(-330, 0, 60)).toBe(true)
  expect(utaraTampak(0, -4.9, 20)).toBe(false); expect(utaraTampak(-160, 21, 100)).toBe(false); expect(utaraTampak(kutub(300, 0)[0], 0, kutub(300, 0)[1])).toBe(false); expect(utaraTampak(-60, 0, 250)).toBe(false)
})
test('muka teras menurut gambar rencana: blok menjorok dan celah gapura berselang di tiap bagian, menyambung tanpa sela, dan tidak menutup poros tangga', () => {
  for (const k of KIPAS) for (let j = 0; j < UNDAK.n; j++) for (const m of [0, 1, 2]) {
    const r = undakR(j), q = susunanBaris(k, m, r), [s0, s1] = bagianKipas(k, r)[m], lebar = (u: { a0: number; a1: number }) => ((u.a1 - u.a0) * Math.PI * r) / 180
    expect(q.map((u) => u.blok)).toEqual(q.length === 5 ? [false, true, false, true, false] : [false, true, false]); expect(q[0].a0).toBe(s0); expect(q.at(-1)!.a1).toBe(s1); expect(q.filter((u) => u.gapura)).toHaveLength(1)
    // hanya bagian di samping belokan gedung terluar yang memakai susunan sempit
    expect(q.length).toBe(r >= BELOKAN.r0 && ((k === KIPAS[0] && m === 0) || (k === KIPAS[2] && m === 2)) ? 3 : 5)
    for (let i = 0; i < q.length; i++) { expect(lebar(q[i])).toBeGreaterThan(4); if (i) expect(q[i].a0).toBe(q[i - 1].a1) }
    for (const t of k.tangga) for (const u of q.filter((v) => v.blok)) expect(Math.min(Math.abs(u.a0 - t), Math.abs(u.a1 - t)) * Math.PI * r / 180).toBeGreaterThan(TANGGA_UTARA.half)
  }
  expect(BLOK.maju).toBeLessThan(5)
})
test('belokan gedung terluar: teras berhenti di dindingnya, dan poros tangga terdekat tetap bebas', () => {
  for (const [k, sisi, t] of [[KIPAS[0], 0, 0], [KIPAS[2], 1, 1]] as const) for (let j = 0; j < UNDAK.n; j++) {
    const r = undakR(j), a = batasKipas(k, r)[sisi], s = r * Math.sin((Math.abs(Math.abs(a) - 35.1) * Math.PI) / 180), dinding = r >= BELOKAN.r0 ? BELOKAN.dalam : r < GEDUNG.kepala ? GEDUNG.halfKepala : GEDUNG.half
    expect(s).toBeCloseTo(dinding - 1, 1); expect((Math.abs(a - k.tangga[t]) * Math.PI * r) / 180).toBeGreaterThan(TANGGA_UTARA.half + 15)
  }
  expect(BELOKAN.r0).toBeGreaterThan(undakR(3)); expect(BELOKAN.r0).toBeLessThan(undakR(4)); expect(batasKipas(KIPAS[1], 600)).toEqual(batasKipas(KIPAS[1], 600, true))
})
test('halaman bertangga dan sayap belakang: sampai di teras teratas, dan sayapnya tidak menabrak menara besar', () => {
  expect(undakY(HALAMAN.sampai)).toBe(undakY(UNDAK.n - 1)); expect(undakY(HALAMAN.dari - 1)).toBeLessThan(undakY(HALAMAN.sampai)); expect(HALAMAN.dari).toBeLessThan(HALAMAN.sampai)
  expect(SAYAP.r0).toBeGreaterThan(MENARA_UTARA.r + MENARA_UTARA.half)
  for (const s of [-1]) for (const r of [SAYAP.r0, SAYAP.r1]) { const [x, z] = kutub(r, s * 35.1, s * (GEDUNG.half + SAYAP.lebar)); expect(inKompleksUtara(x, z)).toBe(true) }
})
test('dinding tengah dan blok lantai dasar tidak bisa ditembus, pelataran di depannya tetap terbuka', () => {
  for (const k of KIPAS) { const c = (k.tangga[0] + k.tangga[1]) / 2; expect(blockedAt(kutub(UNDAK.r0 - DINDING_TENGAH.maju + 1, c)[0], 0, kutub(UNDAK.r0 - DINDING_TENGAH.maju + 1, c)[1])).toBe('kompleks utara'); expect(blockedAt(kutub(UNDAK.r0 - DINDING_TENGAH.maju - 3, c)[0], 0, kutub(UNDAK.r0 - DINDING_TENGAH.maju - 3, c)[1])).toBeNull() }
})

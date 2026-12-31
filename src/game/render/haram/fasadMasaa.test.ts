import { expect, test } from 'bun:test'
import type * as THREE from 'three'
import { GATES, HH } from '../../config/haram'
import { gateSpec } from '../../config/haramGates'
import { ANNEX, ANNEXES, annexNav, annexZ } from '../../config/masaaUpper'
import { KAKI_15, MEZ15, PINTU_MASAA, PINTU_TIMUR, depanMasaa } from '../../config/pintuMasaa'
import { PINTU } from '../../config/pintuFahd'
import { UJUNG, UJUNG_PUSAT, UJUNG_R } from '../../config/ujungSafa'
import { MASAA, MASAA_MID_X, fromMasaa, toMasaa } from '../../config/world'
import { MS_MELAR, MS_MODULES, MS_W, SAFA_LUAR, bidangSafa, diMukaMasaa, fasadMasaa, isiMasaa, padatMasaa, petakMasaa, type PetakMs } from './fasadMasaa'
import { BUKAAN, GERBANG, LEMBAR, MAJU_KAKI, ML, MUKA, NAMA_BENTUK, SATUAN, SUDUT, ULANG, JALUR, bentukKubahSafa, bentukMasaa, type NamaBentuk, type Tingkat } from './masaaLuarGeo'

const X1 = MASAA.x1 + 0.5, X0 = MASAA.x0 - 0.5, Z0 = MASAA.marwahZ - 10.5, Z1 = MASAA.safaZ + 10.5
const lebar = (m: PetakMs) => MS_W[m.m as keyof typeof MS_W] * m.s![0]
const timur = () => petakMasaa().filter((m) => m.m !== 'ms_sudut' && m.m !== 'ms_tiang' && m.p[0] === X1 && m.ry === Math.PI / 2).sort((a, b) => a.p[2] - b.p[2])
const kotakBentuk = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox! }
const segitiga = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3

test("bentuk muka luar Mas'a: setinggi 30 m, selebar yang dipakai penataannya, dan tetap di depan garis dinding", () => {
  for (const [n, w] of Object.entries(MS_W) as [NamaBentuk, number][]) for (const r of [0, 1, 2] as Tingkat[]) {
    const b = kotakBentuk(bentukMasaa(n, r)); expect(b.min.x, n).toBeGreaterThan(-w / 2 - 0.25); expect(b.max.x, n).toBeLessThan(w / 2 + 0.03); expect(Math.min(-b.min.x, b.max.x), n).toBeCloseTo(w / 2, 1)
    expect(b.max.y, n).toBeGreaterThan(HH.masaa); expect(b.max.y, n).toBeLessThan(HH.masaa + 1.2); expect(b.max.z, n).toBeLessThan(1.95); expect(b.min.y, n).toBeCloseTo(n === 'ms_atas' ? 20.4 : 0, 5)
  }
  // yang ada di dalam garis dinding hanya kusen bukaan dan punggung mahkota; bidang kisi dan pilarnya tidak tertutup dinding polos di belakangnya
  for (const n of ['ms_lengkung', 'ms_kotak', 'ms_sempit', 'ms_ujung'] as const) { const p = bentukMasaa(n, 0).getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) < 25) expect(p.getZ(i), n).toBeGreaterThanOrEqual(0) }
})
test('rincian berkurang bersama jaraknya, dan bentuknya cukup ringan', () => {
  for (const n of NAMA_BENTUK) { const [a, b, c] = ([0, 1, 2] as Tingkat[]).map((r) => segitiga(bentukMasaa(n, r))); expect(a, n).toBeLessThan(n === 'ms_gerbang' || n === 'ms_muka' ? 3200 : 2100); expect(b, n).toBeLessThanOrEqual(a); expect(c, n).toBeLessThanOrEqual(b); expect(c, n).toBeLessThan(n === 'ms_gerbang' || n === 'ms_muka' ? 700 : 260) }
  for (const r of [0, 1, 2] as Tingkat[]) expect(segitiga(bentukKubahSafa(UJUNG, r))).toBeLessThan([3000, 1200, 500][r])
})
test('semua titik sah dan garis tegaknya bersatuan', () => {
  for (const n of NAMA_BENTUK) for (const r of [0, 1, 2] as Tingkat[]) { const g = bentukMasaa(n, r), p = g.getAttribute('position').array, u = g.getAttribute('uv').array, m = g.getAttribute('normal').array; for (const a of [p, u, m]) for (const v of a) if (!Number.isFinite(v)) throw new Error(n); for (let i = 0; i < m.length; i += 3) expect(Math.abs(Math.hypot(m[i], m[i + 1], m[i + 2]) - 1)).toBeLessThan(1e-3) }
})
test('bentuknya muat di bola pembungkus yang dipakai untuk memilih tingkat rincian', () => {
  for (const n of [...NAMA_BENTUK, 'ms_kubah'] as const) { const b = kotakBentuk(n === 'ms_kubah' ? bentukKubahSafa(UJUNG, 0) : bentukMasaa(n, 0)), m = MS_MODULES[n]; expect(Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(b.max.y - m.cy, m.cy - b.min.y), Math.max(-b.min.z, b.max.z)), n).toBeLessThanOrEqual(m.r + 1) }
})
test('gambarnya muat di lembarnya dan tidak saling menimpa', () => {
  const l = Object.values(SATUAN); for (const [x, y, w, h] of l) { expect(x + w).toBeLessThanOrEqual(LEMBAR[0]); expect(y + h).toBeLessThanOrEqual(LEMBAR[1]); expect(y).toBeGreaterThanOrEqual(Object.keys(ULANG).length * JALUR) }
  l.forEach(([x, y, w, h], i) => l.slice(i + 1).forEach(([a, b, c, d]) => expect(x < a + c && a < x + w && y < b + d && b < y + h).toBe(false)))
})
test('bukaannya sama dengan bukaan dinding dan gerbangnya', () => {
  const g = gateSpec(GATES.find((q) => q.id === 'salam')!); expect(GERBANG).toEqual({ half: g.half, kaki: g.spring, puncak: g.clear, w: 2 * (g.half + g.pier) } as typeof GERBANG); expect(MUKA).toEqual({ half: (ANNEX.x1 - ANNEX.x0) / 2 - 1.2, h: ANNEX.mouthH, w: ANNEX.x1 - ANNEX.x0 } as typeof MUKA)
  expect(BUKAAN.pintu).toEqual([PINTU_MASAA.half, 0, PINTU_MASAA.h] as never); expect(BUKAAN.mezanin).toEqual([MEZ15.half, MEZ15.y, MEZ15.y + MEZ15.h] as never); expect(PINTU_MASAA.half).toBe(PINTU.half); expect(PINTU_MASAA.h).toBe(PINTU.h)
  // tidak ada segitiga di dalam bukaan pintu, gerbang, dan muka masuk
  for (const [n, h, a, b] of [['ms_pintu', 1.4, 0, 4.2], ['ms_mezanin', 1.4, 5.25, 8.85], ['ms_gerbang', 5, 0, 4.4], ['ms_muka', 5.3, 0, 5]] as const) for (const r of [0, 1, 2] as Tingkat[]) {
    const p = bentukMasaa(n, r).getAttribute('position'); for (let i = 0; i < p.count; i += 3) { const x = [0, 1, 2].reduce((s, k) => s + p.getX(i + k), 0) / 3, y = [0, 1, 2].reduce((s, k) => s + p.getY(i + k), 0) / 3; expect(Math.abs(x) < h - 0.01 && y > a + 0.01 && y < b - 0.01, `${n} ${r} ${x} ${y}`).toBe(false) }
  }
})
test('isi ruas: tepat sepanjang ruasnya, setangkup, lengkungnya tidak ditarik lebih dari 10%, dan bertiang di tiap batasnya', () => {
  for (let len = 0.05; len < 130; len += 0.31) {
    const { isi, tiang } = isiMasaa(len), n = isi.filter(([m]) => m === 'ms_lengkung').length; expect(isi.reduce((s, [, w]) => s + w, 0)).toBeCloseTo(len > 0.02 ? len : 0, 6); expect(isi.map(([m]) => m)).toEqual([...isi].reverse().map(([m]) => m))
    for (const [m, w] of isi) if (m === 'ms_lengkung') expect(Math.abs(w / MS_W[m] - 1), `${len}`).toBeLessThanOrEqual(MS_MELAR + 1e-9)
    expect(tiang).toHaveLength(n ? n + 1 : 0); if (n) { expect(tiang[0]).toBeGreaterThan(0.55); expect(len - tiang[n]).toBeGreaterThan(0.55) }
  }
})
test('dinding timur: sambung-menyambung tanpa celah dan tumpang tindih, kecuali di balik kedua bangunan naik', () => {
  let z = Z0 + SUDUT
  for (const m of timur()) {
    const a = m.p[2] - lebar(m) / 2, k = ANNEXES.map(annexZ).find(([p]) => Math.abs(p - z) < 0.01)
    if (k) { expect(a).toBeCloseTo(k[1], 4); z = k[1] }
    expect(a).toBeCloseTo(z, 4); z = m.p[2] + lebar(m) / 2
  }
  expect(z).toBeCloseTo(Z1 - SUDUT, 4)
})
test('tiap pintu dan gerbang di peta mendapat petaknya sendiri, tepat di tengahnya', () => {
  const g = fasadMasaa(); expect(g.ms_pintu.map((m) => m.p[2]).sort()).toEqual(PINTU_TIMUR.map((p) => p.z).sort()); expect(g.ms_mezanin.map((m) => m.p[2])).toEqual([MEZ15.z])
  expect(g.ms_gerbang.map((m) => m.p[2]).sort()).toEqual(GATES.filter((q) => q.on === 'masaa').map((q) => toMasaa(...q.pos)[1]).sort()); for (const n of ['ms_pintu', 'ms_mezanin', 'ms_gerbang'] as const) for (const m of g[n]) expect(m.s![0]).toBe(1)
  expect(g.ms_muka).toHaveLength(2); expect(g.ms_lengkung.length).toBeGreaterThan(30); expect(g.ms_sudut).toHaveLength(8); expect(g.ms_ujung).toHaveLength(3); expect(g.ms_ujung_sisi).toHaveLength(2); expect(g.ms_kotak).toHaveLength(3); expect(g.ms_sempit).toHaveLength(4)
})
test('semua petak menghadap ke luar bangunannya', () => {
  const kotak = [[X0, X1, Z0, Z1], ...ANNEXES.map((k) => [ANNEX.x0, ANNEX.x1, ...annexZ(k)])]
  for (const { m, p, ry = 0 } of petakMasaa()) if (!['ms_sudut', 'ms_kubah', 'ms_marwah', 'ms_atas', 'ms_kotak', 'ms_sempit'].includes(m) && p[2] < Z1) { const x = p[0] + Math.sin(ry) * 0.5, z = p[2] + Math.cos(ry) * 0.5; expect(kotak.some(([a, b, c, d]) => x > a && x < b && z > c && z < d), `${m} ${p}`).toBe(false) }
})
test('ujung Marwah: tiga lengkung di antara dua pilar biru, tepat dari sudut ke sudut', () => {
  const l = petakMasaa().filter((m) => m.m.startsWith('ms_ujung')).sort((a, b) => a.p[0] - b.p[0]); let x = X0 + SUDUT
  for (const m of l) { expect(m.p[0] - lebar(m) / 2).toBeCloseTo(x, 6); x += lebar(m); expect(m.ry).toBe(Math.PI) } expect(x).toBeCloseTo(X1 - SUDUT, 6); expect(l.map((m) => m.m)).toEqual([...l].reverse().map((m) => m.m))
})
test('ujung Safa: tujuh bidang bersambung mengikuti busurnya, dan tidak menonjol lebih dari yang dipakai tabrakannya', () => {
  const b = bidangSafa(), A = Math.asin(UJUNG.half / UJUNG_R); expect(b).toHaveLength(7); expect(b[0].a0).toBeCloseTo(-A, 9); expect(b[6].a1).toBeCloseTo(A, 9); b.slice(1).forEach((q, i) => expect(q.a0).toBeCloseTo(b[i].a1, 9))
  for (const q of b) expect(Math.abs(q.w / MS_W[q.m] - 1)).toBeLessThanOrEqual(MS_MELAR)
  expect(SAFA_LUAR - ML.depan + ML.tiang.z + ML.tiang.bulat).toBeLessThan(UJUNG.muka); for (const m of petakMasaa().filter((q) => q.m === 'ms_kotak' || q.m === 'ms_sempit')) expect(Math.hypot(m.p[0] - MASAA_MID_X, m.p[2] - UJUNG_PUSAT)).toBeLessThan(UJUNG_R)
})
test('kaki tiangnya padat, tetapi semua pintu, gerbang, tangga luar, dan bangunan naik tetap terbuka', () => {
  const h = (x: number, z: number, pad = 0.45) => diMukaMasaa(...fromMasaa(x, z), pad)
  for (const p of PINTU_TIMUR) { for (let d = -1; d < 8; d += 0.25) expect(diMukaMasaa(...depanMasaa(p.z, d), 0.45), `${p.no} ${d}`).toBe(false); for (const s of [-0.9, 0.9]) expect(diMukaMasaa(...depanMasaa(p.z + s, 0.5), 0.45)).toBe(false) }
  for (const g of GATES.filter((q) => q.on === 'masaa')) { const z = toMasaa(...g.pos)[1]; for (const s of [-4.4, 0, 4.4]) for (let d = 0; d < 6; d += 0.5) expect(h(X1 + d, z + s)).toBe(false) }
  for (let x = X1; x < KAKI_15 + 1; x += 0.5) expect(h(x, MEZ15.z, MEZ15.lebar / 2)).toBe(false)
  for (const k of ANNEXES) { const n = annexNav(k); for (const p of [n.front, n.up0, n.dn0]) expect(diMukaMasaa(...p, 0.45)).toBe(false) }
  expect(h(X1 + MAJU_KAKI - 0.1, -100, 0)).toBe(true); expect(h(X1 + MAJU_KAKI + 0.6, -100)).toBe(false); expect(padatMasaa().length).toBeGreaterThan(20)
})

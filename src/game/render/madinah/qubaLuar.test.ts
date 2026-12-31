import { expect, test } from 'bun:test'
import type { BufferGeometry } from 'three'
import { QB, QUBA_ENTRY, QUBA_GATE, QUBA_WALL, qrow, qubaSitters, qz, type Pt } from '../../config/madinah'
import { GERBANG_SISI, JENDELA_SISI, KUBAH_BESAR, KUBAH_KECIL, LUAR, MENARA, PINTU_SISI, kotakLuar } from '../../config/qubaLuar'
import { H1 } from '../../data/hari1'
import { stepsFor } from '../../data/madinahMission'
import { PETAK, atapQuba, kubahBesar, lengkungTiga, menaraQuba, sisiQuba } from './qubaLuarGeo'
import { qubaMods } from './qubaModules'

const SISI = ['barat', 'timur', 'utara', 'selatan'] as const
const tri = (g: BufferGeometry) => g.getAttribute('position').count / 3
const semua = (r: boolean) => ({ sisi: SISI.map((s) => sisiQuba(s, r)), kubah: kubahBesar(r), atap: atapQuba(r), menara: menaraQuba(r) })
const daftar = (t: ReturnType<typeof semua>) => [...t.sisi.flatMap((s) => [s.batu, s.gambar]), t.kubah.gambar, t.kubah.nyala, t.atap, t.menara.gambar, t.menara.nyala]
const dekat = semua(true), jauh = semua(false), jumlah = (t: ReturnType<typeof semua>) => daftar(t).reduce((n, g) => n + tri(g), 0) + 3 * (tri(t.menara.gambar) + tri(t.menara.nyala))

test('bagian luar Masjid Quba utuh: semua angka sah, garis tegaknya satu satuan, dan jumlah segitiganya terbatas', () => {
  for (const t of [dekat, jauh]) for (const g of daftar(t)) for (const k of ['position', 'normal', 'uv', 'color']) expect((g.getAttribute(k).array as Float32Array).every(Number.isFinite)).toBe(true)
  for (const g of daftar(dekat)) { const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i += 7) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 3) }
  expect(jumlah(dekat)).toBeLessThan(65000); expect(jumlah(jauh)).toBeLessThan(0.6 * jumlah(dekat))
})

test('susunannya sama dengan gambar acuan: 56 kubah kecil, 6 kubah besar, 4 menara di dalam tapak, dan pintu di antara dua gerbang', () => {
  expect(KUBAH_KECIL.length).toBe(56); expect(new Set(KUBAH_KECIL.map((k) => `${k[0].toFixed(2)} ${k[1].toFixed(2)}`)).size).toBe(56)
  expect(KUBAH_BESAR.map((k) => k.jenis).sort()).toEqual(['belakang', 'belakang', 'belakang', 'samping', 'samping', 'utama']); expect(KUBAH_BESAR.find((k) => k.jenis === 'utama')!.x).toBe(0)
  const a = LUAR.menara.alas / 2; expect(MENARA.length).toBe(4)
  for (const [x, z] of MENARA) { expect(Math.abs(x - 640) + a).toBeLessThanOrEqual(LUAR.x + 1e-6); expect(z - a).toBeGreaterThanOrEqual(qz(LUAR.utara) - 1e-6); expect(z + a).toBeLessThanOrEqual(qz(LUAR.selatan - LUAR.sudut) + 1e-6) }
  // tidak ada kubah kecil yang masuk ke alas menara, halaman, atau ruang kubah besar
  for (const [x, d] of KUBAH_KECIL) { expect(MENARA.every(([mx, mz]) => Math.max(Math.abs(640 + x - mx), Math.abs(qz(d) - mz)) > a + 1)).toBe(true); expect(Math.abs(x) < 14 && d < qrow(6)).toBe(false); expect(Math.abs(x) - LUAR.kubahKecil.r > LUAR.hall.x - 0.6 || d - LUAR.kubahKecil.r > LUAR.hall.d1).toBe(true) }
  const [utara, selatan] = GERBANG_SISI; expect(PINTU_SISI.filter((d) => d > selatan.d && d < utara.d).length).toBe(4); for (const d of JENDELA_SISI) for (const g of GERBANG_SISI) expect(Math.abs(d - g.d)).toBeGreaterThan(LUAR.gerbang.half + 0.6)
})

test('gerbang yang dibuka tepat di bukaan tabrakannya, dan bagian dalam tidak menembus muka luar', () => {
  expect(qz(GERBANG_SISI.find((g) => g.buka)!.d)).toBeCloseTo(QUBA_GATE.z, 6); expect(LUAR.gerbang.pintu).toBe(QUBA_GATE.half)
  expect(LUAR.x).toBeGreaterThan(QUBA_WALL.x + QUBA_WALL.t / 2); expect(LUAR.x - (QB.x1 - 640)).toBeLessThan(0.3)
  const l = lengkungTiga(); expect(l[0]).toEqual([LUAR.gerbang.half, LUAR.batu]); expect(Math.max(...l.map((p) => p[1]))).toBeLessThan(LUAR.h - 0.5); for (let i = 0; i < l.length; i++) expect(l[i][0]).toBeCloseTo(-l[l.length - 1 - i][0], 6)
  const m = qubaMods()
  for (const t of m.qb_tiang) { const [sx, , sz] = t.s ?? [1, 1, 1]; expect(Math.abs(t.p[0] - 640) + 0.68 * (sx as number)).toBeLessThan(LUAR.x); expect(t.p[2] - 0.68 * (sz as number)).toBeGreaterThan(qz(LUAR.utara)) }
  for (const j of m.qb_jendela) expect(Math.max(Math.abs(j.p[0] - 640) - QUBA_WALL.x, qz(QUBA_WALL.north) - j.p[2])).toBeLessThan(0) // hanya di muka dalam
})

test('rute misi, rombongan dan tempat duduk tidak menyentuh penopang mihrab, gapura, atau sudut menara', () => {
  const kena = (x: number, z: number) => kotakLuar().some(([a, b, w, d]) => Math.abs(x - a) < w + 0.4 && Math.abs(z - b) < d + 0.4)
  const jalan = (r: Pt[]) => { for (let k = 1; k < r.length; k++) for (let i = 0; i <= 100; i++) { const t = i / 100, x = r[k - 1][0] + (r[k][0] - r[k - 1][0]) * t, z = r[k - 1][1] + (r[k][1] - r[k - 1][1]) * t; if (kena(x, z)) throw new Error(`${x.toFixed(1)}, ${z.toFixed(1)}`) } }
  jalan(H1.toQuba); for (const w of [false, true]) { jalan([...QUBA_ENTRY]); for (const s of stepsFor('quba', w)!) if (s.route) jalan(s.route as Pt[]); expect(qubaSitters(40, w).some(([x, z]) => kena(x, z))).toBe(false) }
})

test('petak lembar gambar tidak saling menindih dan muat di lembarnya', () => {
  const p = Object.entries(PETAK); for (const [n, [x, y, w, h]] of p) { expect(x + w, n).toBeLessThanOrEqual(1024); expect(y + h, n).toBeLessThanOrEqual(1024); for (const [m, [a, b, c, d]] of p) if (m !== n) expect(x < a + c && a < x + w && y < b + d && b < y + h, `${n} ${m}`).toBe(false) }
})

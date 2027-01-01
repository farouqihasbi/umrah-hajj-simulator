import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GATE_SIGNS, MQ, NABAWI_DOORS_F, NABAWI_SCREENS, NABAWI_WOMEN, QB, QUBA_CARPET, QUBA_DOOR_F, QUBA_ENTRY, QUBA_PASSAGE, QUBA_PRAY, QUBA_PRAY_F, QUBA_SCREENS, QUBA_WOMEN, SEKAT_NB, guideSpot, qubaPiers, qubaSitters, type Pt, type Rect, type Screen } from '../config/madinah'
import { QUALITY } from '../state/store'
import { ZAMZAM, nabawiColumns, nabawiSitters } from '../render/madinah/nabawiModules'
import { stepView } from '../logic/mission'
import { stepsFor } from './madinahMission'

const inR = (p: Pt, r: Rect) => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.z0 && p[1] < r.z1
/** jarak titik ke sebuah sekat (ruas sepanjang lebarnya) */
const gap = ([x, z]: Pt, s: Screen) => { const along = s.ry ? z - s.p[2] : x - s.p[0], off = s.ry ? x - s.p[0] : z - s.p[2]; return Math.hypot(Math.max(0, Math.abs(along) - SEKAT_NB.w / 2), off) }
const walk = (route: Pt[]) => route.slice(1).flatMap((b, i) => Array.from({ length: 101 }, (_, k): Pt => [route[i][0] + ((b[0] - route[i][0]) * k) / 100, route[i][1] + ((b[1] - route[i][1]) * k) / 100]))
const QUBA_COLS = qubaPiers()

test('Quba: pria duduk di ruang selatan, wanita di ruang utara di balik sekat; tidak ada yang tercampur', () => {
  const men = qubaSitters(40), women = qubaSitters(30, true)
  for (const p of men) { expect(p[1]).toBeGreaterThan(QB.court.z1); expect(inR(p, QUBA_WOMEN)).toBe(false) }
  for (const p of women) {
    expect(inR(p, QUBA_WOMEN)).toBe(true); expect(p[1]).toBeGreaterThan(QUBA_CARPET.z0 + 1)
    for (const c of QUBA_COLS) expect(Math.hypot(p[0] - c[0], p[1] - c[1])).toBeGreaterThan(1.5)
    for (const s of QUBA_SCREENS) expect(gap(p, s)).toBeGreaterThan(0.8)
    expect(Math.hypot(p[0] - QUBA_PRAY_F[0], p[1] - QUBA_PRAY_F[1])).toBeGreaterThan(2)
  }
  expect(inR(QUBA_PRAY, QUBA_WOMEN)).toBe(false); expect(inR(QUBA_PRAY_F, QUBA_WOMEN)).toBe(true)
})

test('Quba: sekat menutup seluruh lebar masjid kecuali lorong utara dan satu jalan masuk di tiap sisi, dan bebas dari tiang', () => {
  const xs = QUBA_SCREENS.filter((s) => !s.ry).map((s) => s.p[0]), gaps = xs.slice(1).map((x, i) => x - xs[i] - SEKAT_NB.w)
  expect(gaps.filter((g) => g > 1).length).toBe(3); expect(gaps.filter((g) => g > 4).length).toBe(3); expect(Math.min(...gaps)).toBeGreaterThanOrEqual(-1e-9)
  // ujungnya menempel di dinding setebal 0,8 m
  expect(xs[0] - SEKAT_NB.w / 2 - QB.x0).toBeLessThan(0.9); expect(QB.x1 - xs[xs.length - 1] - SEKAT_NB.w / 2).toBeLessThan(0.9)
  // lorong dari pintu utara ke halaman bebas sekat dan diapit sekat di kedua sisinya, tanpa orang duduk di dalamnya
  for (const p of walk([[640, QB.z0], [640, QUBA_WOMEN.z1 + 1]])) for (const s of QUBA_SCREENS) expect(gap(p, s)).toBeGreaterThan(3)
  for (const p of qubaSitters(30, true)) expect(p[0] < QUBA_PASSAGE[0] || p[0] > QUBA_PASSAGE[1]).toBe(true)
  for (const x of QUBA_PASSAGE) expect(QUBA_SCREENS.filter((s) => s.ry && s.p[0] === x).length).toBeGreaterThanOrEqual(8)
  for (const s of QUBA_SCREENS) { expect(gap(QUBA_DOOR_F, s)).toBeGreaterThan(2); for (const c of QUBA_COLS) expect(gap(c, s)).toBeGreaterThan(0.9) }
})

test('misi Quba: pemain wanita shalat di area wanita dan pemain pria di ruang selatan, tanpa menembus sekat atau tiang', () => {
  for (const female of [false, true]) {
    const steps = stepsFor('quba', female)!, i = steps.findIndex((s) => s.id === 'saf'), pray = female ? QUBA_PRAY_F : QUBA_PRAY
    expect(steps[i].route[steps[i].route.length - 1]).toEqual(pray); expect(steps[i + 1].route).toEqual([pray])
    const path = walk([QUBA_ENTRY[2], QUBA_ENTRY[3], ...steps[i].route, ...steps[i + 2].route])
    for (const p of path) { for (const s of QUBA_SCREENS) expect(gap(p, s), `${p}`).toBeGreaterThan(0.8); for (const c of QUBA_COLS) expect(Math.hypot(p[0] - c[0], p[1] - c[1]), `${p}`).toBeGreaterThan(1) }
    if (!female) expect(path.some((p) => inR(p, QUBA_WOMEN))).toBe(false)
  }
  const saf = stepsFor('quba')!.find((s) => s.id === 'saf')!
  expect(stepView(saf, true).text).toContain('area shalat wanita'); expect(stepView(saf, false).text).toContain('sisi kiblat')
  // jumlah dan urutan langkah sama, jadi simpanan lama tetap berlaku
  expect(stepsFor('quba', true)!.map((s) => s.id)).toEqual(stepsFor('quba')!.map((s) => s.id))
})

test('pembimbing menunggu di halaman selama pemain berada di area wanita', () => {
  expect(inR(guideSpot(...QUBA_PRAY_F), QUBA_WOMEN)).toBe(false); expect(guideSpot(...QUBA_PRAY)).toEqual([QUBA_PRAY[0] + 1.6, QUBA_PRAY[1] + 1.8])
  for (const s of QUBA_SCREENS) expect(gap(guideSpot(...QUBA_PRAY_F), s)).toBeGreaterThan(2)
})

test('Nabawi: area wanita mencakup semua pintu wanita di utara dan tidak satu pun pintu lain; jamaah terpisah', () => {
  const near = (g: { x: number; z: number }) => NABAWI_WOMEN.some((r) => g.x >= r.x0 - 0.1 && g.x <= r.x1 + 0.1 && g.z >= r.z0 - 0.1 && g.z <= r.z1)
  for (const g of GATE_SIGNS.filter((s) => s.z < -200)) expect(near(g), g.text).toBe(!!g.women)
  const men = nabawiSitters(42), women = nabawiSitters(28, true)
  for (const p of men) { expect(p[1]).toBeGreaterThan(-120); expect(NABAWI_WOMEN.some((r) => inR(p, r))).toBe(false) }
  for (const p of women) { expect(NABAWI_WOMEN.some((r) => inR(p, r))).toBe(true); for (const s of NABAWI_SCREENS) expect(gap(p, s)).toBeGreaterThan(0.8); for (const c of nabawiColumns()) expect(Math.hypot(p[0] - c[0], p[1] - c[1])).toBeGreaterThan(2) }
  for (const r of NABAWI_WOMEN) expect(women.some((p) => inR(p, r))).toBe(true)
  for (const s of NABAWI_SCREENS) { for (const c of [...nabawiColumns(), ...ZAMZAM]) expect(gap(c, s)).toBeGreaterThan(1.2); expect(s.p[2]).toBeGreaterThan(MQ.zNorth) }
  for (const d of NABAWI_DOORS_F) for (const s of NABAWI_SCREENS) expect(gap(d, s)).toBeGreaterThan(2)
})

test('Nabawi: pada tiap kualitas grafis tiap jamaah punya petak sendiri, di saf yang sama dengan karpetnya, dan saf depan lebih penuh', () => {
  for (const q of Object.values(QUALITY)) for (const f of [false, true]) {
    const l = nabawiSitters(Math.round(q.nabawi * (f ? 0.4 : 0.6)), f)
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) expect(Math.hypot(l[i][0] - l[k][0], l[i][1] - l[k][1])).toBeGreaterThan(1.09)
  }
  const men = nabawiSitters(216); expect(men.filter((p) => p[1] > -97).length).toBeGreaterThan(men.length * 0.55)
})

test('model sekat di GLB sama dengan ukuran tabrakannya dan parameter Rhino', () => {
  const root = join(import.meta.dir, '../../..'), b = readFileSync(join(root, 'public/assets/buildings/nabawi.glb')), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const q = JSON.parse(readFileSync(join(root, 'tools/rhino/interior.json'), 'utf8')).modul.sekat
  expect([q.bentang, q.tinggi, q.puncak]).toEqual([SEKAT_NB.w, SEKAT_NB.h, SEKAT_NB.top])
  const tris = [0, 1, 2].map((l) => g.meshes[g.nodes.find((n: { name: string }) => n.name === `nb_sekat_lod${l}`).mesh].primitives.reduce((s: number, p: { indices: number }) => s + g.accessors[p.indices].count / 3, 0))
  expect(tris[0]).toBeLessThan(2500); expect(tris[1]).toBeLessThan(tris[0] * 0.45); expect(tris[2]).toBeLessThan(tris[1] * 0.45)
})

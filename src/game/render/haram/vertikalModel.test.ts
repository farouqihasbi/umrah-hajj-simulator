import { expect, test } from 'bun:test'
import { inKa } from '../../config/perluasan'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MAKKAH_RIDES } from '../../config/haramEscalators'
import { FAHD_HALL, inPoly } from '../../config/haram'
import { FAHD_RISES, FAHD_STAIR, INCLINES, fahdLanding, inclineHeight } from '../../config/haramStairs'
import { LIFT, LIFTS } from '../../logic/haramLift'
import { ESC_LIFT, VT, escLanes, flightSteps, flights, laneMods, liftMods, postMods, railMods, rails } from '../../data/haramVertikal'
import { VERTIKAL_MODULES, type VertikalModName } from './vertikalModules'

const buf = readFileSync(join(import.meta.dir, '../../../../public/assets/buildings/vertikal_haram.glb')), gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
type Prim = { indices: number; material: number; attributes: Record<string, number> }
const prims = (n: string): Prim[] => gltf.meshes[gltf.nodes.find((q: { name: string }) => q.name === n).mesh].primitives
const tris = (n: string) => prims(n).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (n: string) => { const a = prims(n).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }

test('modul lift, tangga dan eskalator: tiga tingkat detail yang makin ringan, muat di bola pembungkusnya, berkasnya kecil', () => {
  for (const n of Object.keys(VERTIKAL_MODULES) as VertikalModName[]) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), m = VERTIKAL_MODULES[n], b = box(`${n}_lod0`)
    expect(t[0], n).toBeLessThanOrEqual(800); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThan(t[1])
    expect(Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - m.cy, m.cy - b.min[1]), Math.max(-b.min[2], b.max[2])), n).toBeLessThanOrEqual(m.r + 1)
  }
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression'); expect(buf.length).toBeLessThan(300 * 1024)
  // hanya anak tangga yang memakai bahan yang digerakkan
  for (const [n, mat] of [['vt_naik', 'langkah_naik'], ['vt_turun', 'langkah_turun']] as const) expect(prims(`${n}_lod0`).map((p) => gltf.materials[p.material].name)).toEqual([mat])
  // ukuran model sama dengan angka penataan
  const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 2)
  let b = box('vt_naik_lod0'); near(b.max[2], VT.tread); near(-b.min[1], VT.rise)
  b = box('vt_badan_lod0'); near(b.max[0], VT.half); near(b.max[2], VT.tread * 4)
  b = box('vt_anak_lod0'); near(b.max[0] * 2, VT.step[0]); near(b.max[2], VT.step[2])
  b = box('vt_portal_lod0'); near(b.max[0], VT.shaft); near(b.max[1], VT.panel); b = box('vt_daun_lod0'); near(b.max[0] * 2, LIFT.doorHalf)
})

test('eskalator: satu lajur gambar per lajur yang membawa pemain, badannya menyambung dari kaki ke puncak, anak tangga teratas rata lantai', () => {
  const lanes = escLanes(); expect(lanes).toHaveLength(MAKKAH_RIDES.length)
  for (const l of lanes) {
    const g = laneMods(l), h = l.y1 - l.y0, first = g.body[0], last = g.body[g.body.length - 1]
    expect(first.p).toEqual([l.foot[0], l.y0, l.foot[1]]); expect(last.p[1] + VT.body * last.s![1]).toBeCloseTo(l.y1, 6)
    expect(Math.hypot(last.p[0] + Math.sin(last.ry!) * VT.tread * 4 * last.s![2] - l.top[0], last.p[2] + Math.cos(last.ry!) * VT.tread * 4 * last.s![2] - l.top[1])).toBeLessThan(1e-6)
    // setelah bergeser satu anak tangga penuh, yang teratas tepat di lantai puncak; pada fase 0 yang terbawah tersembunyi di bawah lantai
    const top = g.steps[g.steps.length - 1], r = h / Math.round(h / VT.rise)
    expect(top.p[1] + r).toBeCloseTo(l.y1 + ESC_LIFT, 6); expect(g.steps[0].p[1]).toBeCloseTo(l.y0 - r + ESC_LIFT, 6)
    // skala modul hampir 1, jadi bentuk NURBS-nya tidak berubah (badan eskalator ke atap: 3,9% karena tingginya 11,2 m);
    // di Perluasan Raja Abdullah panjang datarnya 14,3 m menurut peta, jadi untuk naik 9,8 m badannya dipendekkan 16% (kemiringan 34,4°)
    const ka = inKa(...l.foot) ? 0.16 : 0
    for (const [m, tol] of [[first, ka || 0.04], [top, ka || 0.01]] as const) { expect(Math.abs(m.s![1] - 1)).toBeLessThan(tol); expect(Math.abs(m.s![2] - 1)).toBeLessThan(tol) }
  }
})

test('tangga: pijakannya di sekitar bidang yang diinjak pemain, tinggi satu anak tangga nyaman, dan pagarnya menyambung tanpa celah', () => {
  for (const f of flights().filter((q) => q.steps)) {
    const st = flightSteps(f), rise = st[1].p[1] - st[0].p[1]
    expect(rise).toBeGreaterThan(0.16); expect(rise).toBeLessThan(0.2); expect(st[0].p[1] - rise / 2).toBeCloseTo(f.h0, 6); expect(st[st.length - 1].p[1] + rise / 2).toBeCloseTo(f.h1, 6)
    for (const m of st) { const h = INCLINES.map((i) => inclineHeight(i, m.p[0], m.p[2])).filter((v): v is number => v !== null); if (h.length) expect(Math.min(...h.map((v) => Math.abs(v - m.p[1])))).toBeLessThan(rise / 2 + 0.01) }
  }
  for (const r of rails()) {
    const ms = railMods(r), n = ms.length, L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1])
    expect(n * ms[0].s![2]).toBeCloseTo(L, 6)
    // ujung modul terakhir (setengah panjangnya, dinaikkan sebesar kemiringannya) tepat di ujung pagar
    expect(ms[n - 1].p[1] + (ms[n - 1].k! * ms[n - 1].s![2]) / 2).toBeCloseTo(r.yb, 6); expect(ms[0].s![2]).toBeGreaterThan(0.6); expect(ms[0].s![2]).toBeLessThan(1.5)
  }
  const posts = postMods(rails()); for (const [i, a] of posts.entries()) for (const b of posts.slice(i + 1)) expect(Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])).toBeGreaterThanOrEqual(0.3)
})

test('bordes tangga Raja Fahd: di tengah tinggi, di dalam dinding sayap, dan menyentuh ujung kedua ruas', () => {
  for (const s of [1, -1] as const) for (const [r, { h0, mid, h1 }] of FAHD_RISES.entries()) {
    const l = fahdLanding(s); expect(mid).toBeCloseTo((h0 + h1) / 2, 6)
    for (const [x, z] of l.poly) expect({ s, x, on: inPoly(x, z, FAHD_HALL) }).toEqual({ s, x, on: true })
    const [f1, f2] = INCLINES.filter((i) => i.id.startsWith(s > 0 ? 'fahd_s' : 'fahd_u')).slice(r * 2)
    expect([f1.h0, f1.h1, f2.h0, f2.h1]).toEqual([h0, mid, mid, h1])
    // selangkah melewati ujung ruas pertama dan sebelum kaki ruas kedua, orang berdiri di bordes
    for (const [p, q] of [[f1.bottom, f1.top], [f2.top, f2.bottom]]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); expect(inPoly(q[0] + ((q[0] - p[0]) / L) * 0.7, q[1] + ((q[1] - p[1]) / L) * 0.7, l.poly)).toBe(true) }
  }
  expect(FAHD_STAIR.b2 - FAHD_STAIR.b1).toBeGreaterThan(FAHD_STAIR.width)
})

test('lift: satu muka pintu per lantai tiap lift, menghadap arah pintunya, dan keempat sisi poros tertutup sampai mahkota', () => {
  const g = liftMods(); expect(g.portal).toHaveLength(LIFTS.reduce((n, l) => n + l.ys.length, 0)); expect(g.crown).toHaveLength(LIFTS.length)
  for (const l of LIFTS) {
    const mine = (m: { p: number[] }) => Math.hypot(m.p[0] - l.at[0], m.p[2] - l.at[1]) < 2, H = l.ys[l.ys.length - 1] + VT.panel
    for (const p of g.portal.filter(mine)) expect((p.p[0] - l.at[0]) * l.door[0] + (p.p[2] - l.at[1]) * l.door[1]).toBeCloseTo(VT.shaft, 6)
    const tall = (turn: number) => [...g.wall, ...g.portal].filter((m) => mine(m) && Math.abs(Math.cos(m.ry! - Math.atan2(l.door[0], l.door[1]) - turn) - 1) < 1e-6).reduce((n, m) => n + m.s![1] * VT.panel, 0)
    for (const t of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) expect(tall(t)).toBeCloseTo(H - l.ys[0], 6)
    expect(g.crown.find(mine)!.p[1]).toBe(H)
  }
})

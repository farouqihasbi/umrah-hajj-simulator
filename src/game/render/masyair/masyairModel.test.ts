import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { inPoly, type Pt } from '../../config/haram'
import { HAJI, HAJI_BOUNDS, HAJI_STEPS, HAJI_ZONES, type HajiZone } from '../../data/haji'
import { JAMARAT, MINA_DALAM, type Rect5 } from '../../data/masyairOsm'
import { ZONES } from '../../data/madinahMission'
import * as M from './modules'

const buf = readFileSync(join(import.meta.dir, '../../../../public/assets/buildings/masyair.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const prims = (name: string) => gltf.meshes[gltf.nodes.find((n: { name: string }) => n.name === name).mesh].primitives as { indices: number; attributes: { POSITION: number } }[]
const tris = (name: string) => prims(name).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (name: string) => { const a = prims(name).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const NAMES = Object.keys(M.MASYAIR_MODULES) as M.MasyairModName[]

test('tiap modul punya tiga tingkat detail yang tidak makin berat dan muat di bola pembungkusnya', () => {
  for (const n of NAMES) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), b = box(`${n}_lod0`), m = M.MASYAIR_MODULES[n]
    expect(t[0]).toBeLessThanOrEqual(30000); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThanOrEqual(t[1])
    const cs = [b.min[0], b.max[0]].flatMap((x) => [b.min[1], b.max[1]].flatMap((y) => [b.min[2], b.max[2]].map((z) => Math.hypot(x, y - m.cy, z))))
    if (n === 'eskalator') expect(Math.hypot(b.max[0], b.max[1] - m.cy)).toBeLessThanOrEqual(m.r) // bundar: sudut kotaknya kosong
    else if (!['gunung', 'jabal_rahmah'].includes(n)) expect(Math.max(...cs), n).toBeLessThanOrEqual(m.r + 1.5)
  }
})

test('ukuran yang bersumber: tenda 8 × 8 m, menara 60 m, tugu Jabal Rahmah di atas bukit 65 m', () => {
  expect(box('tenda_lod2').max[0] - box('tenda_lod2').min[0]).toBeCloseTo(8, 1); expect(box('menara_masyair_lod0').max[1]).toBeCloseTo(60, 1)
  expect(box('jabal_rahmah_lod0').max[1]).toBeCloseTo(65 + 0.5 + 7, 0)
  expect(M.haramMosque().towers[0].s![1] * 60).toBeCloseTo(32, 5)
})

/** tempat yang tidak bisa dilewati pemain (jarak aman 0,5 m) */
function blocked(zone: HajiZone, x: number, z: number): string | null {
  const rect = ([cx, cz, L, W, ry]: Rect5) => { const dx = x - cx, dz = z - cz, u = dx * Math.cos(ry) - dz * Math.sin(ry), v = dx * Math.sin(ry) + dz * Math.cos(ry); return Math.abs(u) < L / 2 + 0.5 && Math.abs(v) < W / 2 + 0.5 }
  const b4 = (b: M.Box4) => x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.5 && z < b.z1 + 0.5
  const group = (p: Pt) => rect([p[0], p[1] - 9, 16.2, 9.2, 0]), near = (p: Pt, r: number) => Math.hypot(x - p[0], z - p[1]) < r + 0.5
  if (M.LAMPS[zone].some((l) => near([l.p[0], l.p[2]], 0.3))) return 'lampu'
  if (zone !== 'jamarat' && rect([...M.BOARD_AT, 7.6, 0.6, 0])) return 'papan'
  if (zone === 'mina') return MINA_DALAM.some(rect) ? 'tenda' : group(HAJI.tent) ? 'rombongan' : null
  if (zone === 'arafah') return M.TREES.some((p) => near(p, 0.3)) ? 'pohon' : M.ARAFAH_BLOCKS.some(rect) ? 'tenda' : group(HAJI.wukuf) ? 'rombongan' : b4(M.NAMIRAH_BOX) ? 'namirah' : inPoly(x, z, M.rahmahPoly()) ? 'rahmah' : null
  if (zone === 'muzdalifah') return b4(M.HARAM_BOX) ? 'masjid' : null
  if ([...M.columnPoints(), ...M.armPoints()].some((p) => near(p, 1.35))) return 'kolom'
  return JAMARAT.jumrah.some(([jx, jz]) => ((x - jx) / 18.6) ** 2 + ((z - jz) / 9.2) ** 2 < 1) ? 'jumrah' : null
}
test('rute misi dari halte sampai tujuan tidak terhalang apa pun', () => {
  let zone = '', from: Pt = [0, 0]
  for (const s of HAJI_STEPS) {
    if (s.zone !== zone) { zone = s.zone; from = ZONES[zone as HajiZone].spawn as Pt }
    for (const to of s.route) {
      const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]))
      for (let i = 0; i <= n; i++) { const x = from[0] + ((to[0] - from[0]) * i) / (n || 1), z = from[1] + ((to[1] - from[1]) * i) / (n || 1); expect({ langkah: s.id, x: Math.round(x), z: Math.round(z), oleh: blocked(zone as HajiZone, x, z) }).toEqual({ langkah: s.id, x: Math.round(x), z: Math.round(z), oleh: null }) }
      from = to
    }
  }
})

test('halte, lampu, tenda dan jamaah tidak saling menembus', () => {
  for (const z of HAJI_ZONES) {
    expect(blocked(z, ...(ZONES[z].spawn as Pt))).toBeNull(); expect(blocked(z, ...(ZONES[z].bus as Pt))).toBeNull()
    const ppl = M.people(z, 80), b = HAJI_BOUNDS[z]; expect(ppl.length).toBe(80)
    for (const [x, pz] of ppl) { const o = blocked(z, x, pz); expect({ z, x, pz, o: o === 'lampu' || o === 'pohon' ? null : o }).toEqual({ z, x, pz, o: null }); expect(x > b.x0 && x < b.x1 && pz > b.z0 && pz < b.z1).toBe(true) }
  }
  for (const l of M.LAMPS.mina) expect(MINA_DALAM.some(([x, z, L, W]) => Math.hypot(l.p[0] - x, l.p[2] - z) < Math.min(L, W) / 2)).toBe(false)
  for (const l of [...M.LAMPS.arafah, ...M.trees()]) expect(M.ARAFAH_BLOCKS.some(([x, z, L, W]) => Math.abs(l.p[0] - x) < L / 2 && Math.abs(l.p[2] - z) < W / 2)).toBe(false)
})

test('tiga jumrah berurutan timur ke barat di dalam jembatan, dan tiap petak tenda terisi modul', () => {
  const [u, w, a] = JAMARAT.jumrah
  expect(u[0]).toBeGreaterThan(w[0]); expect(w[0]).toBeGreaterThan(a[0])
  for (const [x, z] of JAMARAT.jumrah) for (const [dx, dz] of [[18, 0], [-18, 0], [0, 9], [0, -9]]) expect(inPoly(x + dx, z + dz, JAMARAT.jembatan)).toBe(true)
  expect(M.minaTents().length).toBeGreaterThan(MINA_DALAM.length * 3)
})

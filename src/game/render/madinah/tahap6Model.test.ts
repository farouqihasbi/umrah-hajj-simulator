import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CHAMBER, MINARETS, MQ, fenceRuns, type Pt } from '../../config/madinah'
import { TO_BAQI, BAQI_TO_HALTE } from '../../data/ziarahMd'
import { H1 } from '../../data/hari1'
import { NABAWI_STEPS, QUBA_STEPS } from '../../data/madinahMission'
import { MIQAT, MIQAT_PATHS, MIQAT_STEPS } from '../../data/miqat'
import { LAYANAN_MODULES, PROP_NAMES, airportColumns, hajjMasts, hotelFacades } from '../transit/layananModules'
import { AP, AP_CLAIM, AP_GUIDE, AP_LANE_X, AP_QUEUE, AP_SPAWN, AP_BUS_DOOR } from '../../config/airport'
import * as N from './nabawiModules'

const load = (f: string) => {
  const buf = readFileSync(join(import.meta.dir, `../../../../public/assets/buildings/${f}.glb`)), g = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
  const prims = (n: string) => g.meshes[g.nodes.find((o: { name: string }) => o.name === n).mesh].primitives as { indices: number; attributes: { POSITION: number } }[]
  return {
    tris: (n: string) => prims(n).reduce((s, p) => s + g.accessors[p.indices].count / 3, 0),
    box: (n: string) => { const a = prims(n).map((p) => g.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } },
  }
}
const NB = load('nabawi'), NL = load('nabawi_luar'), LY = load('layanan')

test('tiap modul punya tiga tingkat detail yang makin ringan dan muat di bola pembungkusnya; benda dalam ruangan ringan', () => {
  for (const [G, T] of [[NB, N.NABAWI_MODULES], [NL, N.NABAWI_LUAR_MODULES], [LY, LAYANAN_MODULES]] as const) for (const [n, m] of Object.entries(T)) {
    const t = [0, 1, 2].map((l) => G.tris(`${n}_lod${l}`)), b = G.box(`${n}_lod0`)
    expect(t[0]).toBeLessThanOrEqual(30000); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThanOrEqual(t[1])
    const far = Math.max(...[b.min[0], b.max[0]].flatMap((x) => [b.min[1], b.max[1]].flatMap((y) => [b.min[2], b.max[2]].map((z) => Math.hypot(x, y - m.cy, z)))))
    expect(far, n).toBeLessThanOrEqual(m.r + 1.5)
  }
  for (const p of PROP_NAMES) expect(LY.tris(p), p).toBeLessThan(1500)
})
test('bahan yang diatur terang lampunya ada di berkasnya', () => {
  const mats = (f: string) => { const b = readFileSync(join(import.meta.dir, `../../../../public/assets/buildings/${f}.glb`)); return (JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')).materials as { name: string }[]).map((m) => m.name) }
  expect(mats('nabawi')).toContain('nabawi'); for (const n of ['nb_luar', 'cahaya']) expect(mats('nabawi_luar')).toContain(n)
})
test('ukuran yang bersumber', () => {
  expect(NL.box('menara_nb104_lod0').max[1]).toBeCloseTo(104, -0.5); expect(NL.box('menara_nb70_lod0').max[1]).toBeCloseTo(70, -0.5); for (const k of ['menara_utama', 'menara_salam']) expect(NL.box(`${k}_lod0`).max[1]).toBeCloseTo(70, -0.5); expect(NB.box('menara_birali_lod0').max[1]).toBeCloseTo(64, -0.5)
  /* tepi kain 14,04 m; mustakanya sampai 15,9 m */ expect(NL.box('payung_lod0').max[1]).toBeCloseTo(15.9, 1); expect(NL.box('payung_tutup_lod0').max[1]).toBeCloseTo(21.07, 1); expect(NL.box('payung_lod0').max[0] * 2).toBeCloseTo(26, 0)
  const bus = LY.box('bus_lod1'); expect(bus.max[1]).toBeCloseTo(3.68, 1)
  expect(MINARETS.length).toBe(10); expect(N.birAliDomes().length).toBe(13); expect(N.birAliTowers().length + 1).toBe(5)
  expect(N.plazaUmbrellas().length).toBe(250)
})
const walk = (path: Pt[], f: (x: number, z: number) => string | null, id: string) => {
  for (let k = 1; k < path.length; k++) {
    const [a, b] = [path[k - 1], path[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)
    for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / (n || 1), z = a[1] + ((b[1] - a[1]) * i) / (n || 1); expect({ id, x: +x.toFixed(1), z: +z.toFixed(1), oleh: f(x, z) }).toEqual({ id, x: +x.toFixed(1), z: +z.toFixed(1), oleh: null }) }
  }
}
test('rute misi di Masjid Nabawi tidak menabrak pagar, pilar gerbang, bangunan layanan, tiang payung, tiang ruang shalat, menara atau kamar makam', () => {
  const poles = [...N.plazaUmbrellas(), ...N.courtUmbrellas()].map((m) => [m.p[0], m.p[2]] as Pt), cols = N.nabawiColumns(), runs = fenceRuns(), piers = N.fencePiers()
  const seg = (x: number, z: number, a: Pt, b: Pt) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
  // tabrakan pagar setebal 1,5 m dan pilar 1,5 × 1,5 m, ditambah 0,4 m jari-jari badan pemain dan 0,3 m kelonggaran
  const hit = (x: number, z: number) => (runs.some((r) => seg(x, z, r.a, r.b) < 1.45) ? 'pagar' : piers.some((p) => Math.max(Math.abs(p.p[0] - x), Math.abs(p.p[2] - z)) < 1.45) ? 'pilar' : N.inService(x, z, 0.7) ? 'layanan' : poles.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.4) ? 'payung' : cols.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.4) ? 'tiang' : MINARETS.some((p) => Math.max(Math.abs(p[0] - x), Math.abs(p[1] - z)) < 3.5) ? 'menara' : x > CHAMBER.x0 - 0.5 && x < CHAMBER.x1 + 0.5 && z > CHAMBER.z0 - 0.5 && z < CHAMBER.z1 + 0.5 ? 'hujrah' : null)
  for (const steps of [NABAWI_STEPS, QUBA_STEPS]) { let from: Pt | null = null; for (const s of steps) { if (s.zone !== 'city') { from = null; continue } walk([...(from ? [from] : []), ...(s.route as Pt[])], hit, s.id); from = (s.route as Pt[]).at(-1)! } }
  walk(H1.toBus, hit, 'bus'); walk(TO_BAQI, hit, 'kebaqi'); walk([TO_BAQI.at(-1)!, ...(NABAWI_STEPS.find((s) => s.id === 'baqi')!.route as Pt[])], hit, 'kebaqi-baqi'); walk(BAQI_TO_HALTE, hit, 'baqihalte'); for (const c of N.COURTS) expect(cols.some(([x, z]) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1)).toBe(false)
  for (const a of N.nabawiColumns()) expect(a[0] >= MQ.x0 && a[0] <= MQ.x1).toBe(true)
})
test('rute misi miqat dan lintasan rombongan tidak menabrak pilar, kolam, atau bangunan Bir Ali', () => {
  const piers = N.birAliPiers(), hit = (x: number, z: number) => (piers.some((p) => Math.abs(p[0] - x) < 1.4 && Math.abs(p[1] - z) < 1.3) ? 'pilar' : Math.hypot(x - N.BA_POOL[0], z - N.BA_POOL[1]) < 3.1 ? 'kolam' : N.BA_PALMS.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.8) ? 'pohon' : Math.abs(z - N.BA.z1) < 1 && Math.abs(x) > 3 && Math.abs(x) < 41 ? 'dinding' : null)
  let from: Pt = MIQAT.park
  for (const s of MIQAT_STEPS.filter((q) => q.zone === 'birali')) { walk([from, ...(s.route as Pt[])], hit, s.id); from = (s.route as Pt[]).at(-1)! }
  for (const [k, p] of Object.entries(MIQAT_PATHS)) walk(p, hit, k)
})
test('jalur kedatangan bandara bebas dari kolom palem dan tiang tenda haji; fasad hotel tidak menutup pintu lobi', () => {
  const pts = [...airportColumns('med').map((m) => [m.p[0], m.p[2]] as Pt), ...hajjMasts()], hit = (x: number, z: number) => (pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.8) ? 'kolom' : null)
  walk([AP_SPAWN, AP_QUEUE, [AP_LANE_X, -15], AP_CLAIM, [-14.2, -6], [-14.2, 8], [0, 12], [0, 18], AP_GUIDE, [0, 28], AP_BUS_DOOR], hit, 'bandara'); expect(AP.h).toBe(18)
  expect(hotelFacades().toko.some(({ p }) => Math.abs(p[0] + 21) < 5 && p[2] < 212 && p[2] > 205)).toBe(false)
})

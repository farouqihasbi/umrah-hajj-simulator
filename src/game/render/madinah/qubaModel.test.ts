import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { QB, QUBA_BAY, QUBA_BIG, QUBA_ENTRY, QUBA_GATE, QUBA_PIER, QUBA_SCREENS, QUBA_WALL, QUBA_WALLS, SEKAT_NB, qubaPiers, qubaSitters, qrow, qz, solidRuns, type Pt } from '../../config/madinah'
import { H1 } from '../../data/hari1'
import { MADINAH_STEPS, stepsFor } from '../../data/madinahMission'
import { newMission, stepMission } from '../../logic/mission'
import { LUAR } from '../../config/qubaLuar'
import { BENTUK_KUBAH } from './qubaLuarGeo'
import { PLAYER } from '../../config/world'
import { LEMARI } from '../../config/quba'
import { QUBA_DALAM_MODULES, QUBA_MODULES, DINDING_KIBLAT, qubaDalamMods, qubaMods, qubaSlabs, type QubaModName } from './qubaModules'

const root = join(import.meta.dir, '../../../..'), buf = readFileSync(join(root, 'public/assets/buildings/quba.glb')), g = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
type Prim = { indices: number; attributes: { POSITION: number; COLOR_0?: number }; material: number }
const prims = (n: string) => g.meshes[g.nodes.find((o: { name: string }) => o.name === n).mesh].primitives as Prim[]
const tris = (n: string) => prims(n).reduce((s, p) => s + g.accessors[p.indices].count / 3, 0)
const box = (n: string) => { const a = prims(n).map((p) => g.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const names = Object.keys(QUBA_MODULES) as QubaModName[], mods = qubaMods(), isi = qubaDalamMods(), P = JSON.parse(readFileSync(join(root, 'tools/rhino/interior.json'), 'utf8')).modul

test('tiap modul Quba punya tiga tingkat detail yang makin ringan, muat di bola pembungkusnya, dan terpasang', () => {
  for (const n of names) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), b = box(`${n}_lod0`), m = QUBA_MODULES[n]
    expect(t[0], n).toBeLessThanOrEqual(30000); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThanOrEqual(t[1]); expect(mods[n].length, n).toBeGreaterThan(0)
    const far = Math.max(...[b.min[0], b.max[0]].flatMap((x) => [b.min[1], b.max[1]].flatMap((y) => [b.min[2], b.max[2]].map((z) => Math.hypot(x, y - m.cy, z)))))
    expect(far, n).toBeLessThanOrEqual(m.r + 1.5)
  }
  expect(buf.length).toBeLessThan(1.6e6)
})

test('ukuran yang bersumber: tapak, kisi denah, jumlah kubah besar, dan tinggi', () => {
  expect(((QB.x1 - QB.x0) * (QB.z1 - QB.z0)) / 4987).toBeCloseTo(1, 1); expect(QB.x1 - QB.x0).toBeCloseTo(53, -0.5) // tapak OpenStreetMap
  // letak baris tiang yang dibaca dari gambar denah (m dari muka selatan): kelompok tiang, tepi halaman, serambi utara
  const near = (d: number, list: readonly number[]) => Math.min(...list.map((v) => Math.abs(v - d)))
  for (const d of [17, 19.5, 31.5, 33.9]) expect(near(d, QUBA_BIG.rows), `${d}`).toBeLessThan(0.25)
  const rows = Array.from({ length: 11 }, (_, k) => qrow(k)); for (const d of [39.9, 45.8, 51.5, 57.3, 63, 68.8, 74.7, 80.2, 86.2, 92.3]) expect(near(d, rows), `${d}`).toBeLessThan(0.4)
  expect(mods.qb_kubah_besar.length + mods.qb_kubah_utama.length).toBe(6); expect(mods.qb_kubah_kecil.length).toBe(56) // 56 kubah kecil: Saudipedia, dan dihitung pada gambar acuan
  // tinggi dari gambar tampak: dinding 12,0, kubah kecil 14,6, kubah besar 20,1, kubah utama 26,1; menara 47 sampai 48 m
  for (const [a, b] of [[LUAR.h + LUAR.mahkota.h, 12], [LUAR.kubahKecil.puncak, 14.6], [BENTUK_KUBAH.belakang.puncak, 20.1], [BENTUK_KUBAH.samping.puncak, 20.1], [BENTUK_KUBAH.utama.puncak, 26.1]]) expect(Math.abs(a - b)).toBeLessThan(0.5)
  expect(LUAR.menara.puncak).toBeGreaterThanOrEqual(47); expect(LUAR.menara.puncak).toBeLessThanOrEqual(48)
})

test('parameter Rhino memakai kisi dan tiang yang sama dengan permainan', () => {
  expect([P.qb_lengkung.bentang, P.qb_atap_kecil.bentang]).toEqual([QUBA_BAY, QUBA_BAY]); expect([P.qb_tiang.kaki, P.qb_lengkung.kaki]).toEqual([QUBA_PIER, QUBA_PIER]); expect(P.qb_kubah_kecil.bentang).toBeCloseTo(QUBA_BAY - 2 * QUBA_PIER, 6)
  for (const n of ['qb_lengkung_besar', 'qb_pita_besar', 'qb_kubah_besar', 'qb_kubah_utama']) expect(P[n].bentang, n).toBeCloseTo(2 * QUBA_BIG.half, 6)
  for (const n of ['qb_lengkung', 'qb_lengkung_besar', 'qb_kubah_kecil', 'qb_kubah_besar', 'qb_kubah_utama', 'qb_layar']) expect(P[n].awal, n).toBe(P.qb_tiang.awal)
  // pendentif menempel di pita lengkung: puncak lengkungnya sama
  expect(P.qb_kubah_besar.puncak).toBe(P.qb_lengkung_besar.puncak); expect(P.qb_kubah_kecil.puncak).toBe(P.qb_lengkung.puncak)
  expect(mods.qb_tiang.map((m) => [m.p[0], m.p[2]])).toEqual(qubaPiers())
})

test('mihrab di sumbu tengah menghadap jamaah, mimbar di kanannya (barat), dan kaligrafi masih bidang kosong bertanda', () => {
  const mihrab = DINDING_KIBLAT, [mimbar] = isi.qd_mimbar
  expect(mihrab.p[0]).toBe(640); expect(mimbar.ry).toBe(Math.PI); expect(mimbar.p[0]).toBeLessThan(637); expect(mihrab.p[2]).toBeCloseTo(qz(QUBA_WALL.qibla), 1)
  const hole = qubaSlabs().filter((s) => s.y0 < 6 && s.x - s.w / 2 < 640 && s.x + s.w / 2 > 640 && s.z > QB.court.z1 && s.z < mihrab.p[2] + 0.1); expect(hole.length).toBe(0)
  expect(readFileSync(join(import.meta.dir, 'qubaDalamTex.ts'), 'utf8')).toContain('perlu aset kaligrafi')
})

test('rute misi dan rombongan di Quba tidak menabrak tiang, dinding, lemari, mimbar, atau orang duduk', () => {
  const piers = qubaPiers(), walls = QUBA_WALLS.flatMap((s) => solidRuns(s, QUBA_GATE.half)), T = QUBA_WALL.t / 2 + 0.4
  const boxes = [...mods.qb_lemari.map((m) => { const side = Math.abs(Math.sin(m.ry ?? 0)) > 0.5; return [m.p[0], m.p[2], side ? 0.3 : 1.2, side ? 1.2 : 0.3] }), ...isi.qd_mimbar.map((m) => [m.p[0], m.p[2] - 1.7, 0.75, 1.75]), ...isi.qd_lemari.map((m) => { const r = m.ry ?? 0, side = Math.abs(Math.sin(r)) > 0.5, t = LEMARI.tebal / 2; return [m.p[0] + t * Math.sin(r), m.p[2] + t * Math.cos(r), side ? t : LEMARI.lebar / 2, side ? LEMARI.lebar / 2 : t] })]
  const hit = (x: number, z: number) => (piers.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - z)) < QUBA_PIER + 0.4) ? 'tiang' : walls.some(({ a, b }) => x > Math.min(a[0], b[0]) - T && x < Math.max(a[0], b[0]) + T && z > Math.min(a[1], b[1]) - T && z < Math.max(a[1], b[1]) + T) ? 'dinding' : boxes.some(([a, b, w, d]) => Math.abs(a - x) < w + 0.4 && Math.abs(b - z) < d + 0.4) ? 'perabot' : null)
  const walk = (r: Pt[], id: string) => { for (let k = 1; k < r.length; k++) for (let i = 0; i <= 200; i++) { const x = r[k - 1][0] + ((r[k][0] - r[k - 1][0]) * i) / 200, z = r[k - 1][1] + ((r[k][1] - r[k - 1][1]) * i) / 200; expect({ id, x: +x.toFixed(1), z: +z.toFixed(1), oleh: hit(x, z) }).toEqual({ id, x: +x.toFixed(1), z: +z.toFixed(1), oleh: null }) } }
  for (const female of [false, true]) walk([...QUBA_ENTRY, ...stepsFor('quba', female)!.filter((s) => ['saf', 'shalat', 'baca'].includes(s.id)).flatMap((s) => s.route as Pt[])], female ? 'wanita' : 'pria')
  walk(H1.toQuba, 'rombongan'); walk([(stepsFor('quba', false)!.find((s) => s.id === 'baca')!.route as Pt[]).at(-1)!, ...(MADINAH_STEPS.find((s) => s.id === 'qiblatain')!.busRoute as Pt[])], 'kebus')
  for (const female of [false, true]) for (const [x, z] of qubaSitters(40, female)) expect(hit(x, z)).toBe(null)
})

test('pejalan yang mengikuti pembimbing (memotong sudut di tiap titik rute) menyelesaikan misi Quba tanpa menyentuh tiang, dinding, atau sekat', () => {
  const piers = qubaPiers(), walls = QUBA_WALLS.flatMap((s) => solidRuns(s, QUBA_GATE.half)), r = PLAYER.radius
  const touch = (x: number, z: number) => piers.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - z)) < QUBA_PIER + r) || walls.some(({ a, b }) => x > Math.min(a[0], b[0]) - QUBA_WALL.t / 2 - r && x < Math.max(a[0], b[0]) + QUBA_WALL.t / 2 + r && z > Math.min(a[1], b[1]) - QUBA_WALL.t / 2 - r && z < Math.max(a[1], b[1]) + QUBA_WALL.t / 2 + r)
    || QUBA_SCREENS.some(({ p, ry }) => { const dx = Math.abs(x - p[0]), dz = Math.abs(z - p[1]), side = Math.abs(Math.sin(ry)) > 0.5; return (side ? dz : dx) < SEKAT_NB.w / 2 + r && (side ? dx : dz) < 0.1 + r })
  for (const female of [false, true]) {
    const steps = stepsFor('quba', female)!; let st = { ...newMission(), index: steps.findIndex((s) => s.id === 'halaman'), zone: 'city' }, [x, z] = QUBA_ENTRY[0], n = 0
    while (!st.done && n++ < 20000) {
      const t = stepMission(st, steps, 'city', x, z, 1, true, {}); st = t.state; if (!t.goal || t.near) continue
      const d = Math.max(0.05, t.dist); x += ((t.goal[0] - x) / d) * 0.05; z += ((t.goal[1] - z) / d) * 0.05
      if (touch(x, z)) throw new Error(`${female ? 'wanita' : 'pria'} menabrak di ${x.toFixed(1)}, ${z.toFixed(1)} (langkah ${steps[st.index]?.id})`)
    }
    expect(st.done).toBe(true)
  }
})

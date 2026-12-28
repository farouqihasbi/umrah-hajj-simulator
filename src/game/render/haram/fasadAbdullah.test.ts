import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GATES, HH, KA_EXT, distSeg, inPoly, type Pt } from '../../config/haram'
import { GERBANG_ABDULLAH, gateById, gateFrame, gatePoint, gateSpec, padatGerbang } from '../../config/haramGates'
import { MENARA } from '../../config/menaraHaram'
import { BRIDGE, KA_GATE, KA_TOP } from '../../config/perluasan'
import { KA_Y } from '../../config/perluasanDasar'
import { blockedAt } from '../../data/haramObstacles'
import { KA_WALLS } from '../../data/perluasan'
import { KA_MELAR, KA_W, fasadAbdullah, isiAtas, petakAtas, petakBawah, type KaModName, type PetakKa } from './fasadAbdullah'

const dir = join(import.meta.dir, '../../../..'), buf = readFileSync(join(dir, 'public/assets/buildings/fasad_haram.glb')), gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const box = (n: string) => { const a = gltf.meshes[gltf.nodes.find((q: { name: string }) => q.name === n).mesh].primitives.map((p: { attributes: Record<string, number> }) => gltf.accessors[p.attributes.POSITION]) as { min: number[]; max: number[] }[]; return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const lebar = (m: PetakKa) => KA_W[m.m] * m.s![0], atas = (n: string) => n.startsWith('ka_atas')
const sisi = (p: Pt[], i: number): [Pt, Pt] => [p[i], p[(i + 1) % p.length]]
/** petak di satu sisi (tanpa lajur serong sudutnya), urut dari ujung awalnya */
function diSisi(list: PetakKa[], [a, b]: [Pt, Pt]) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = -Math.atan2(b[1] - a[1], b[0] - a[0])
  return { len, isi: list.filter((m) => distSeg(m.p[0], m.p[2], a, b) < 0.01 && Math.abs(Math.sin(m.ry! - ang)) < 1e-6).map((m) => ({ m, t: Math.hypot(m.p[0] - a[0], m.p[2] - a[1]) })).sort((x, y) => x.t - y.t) }
}

test('model fasad Raja Abdullah: tingginya 35,5 dan 42 m, selebar yang dipakai penataannya, dan tetap di depan garis dinding', () => {
  for (const [n, w] of Object.entries(KA_W)) for (const l of [0, 1, 2]) {
    const b = box(`${n}_lod${l}`); expect(b.max[0] - b.min[0], n).toBeCloseTo(w, 1); expect(Math.abs(b.max[1] - (atas(n) ? KA_Y.top : HH.ka)), n).toBeLessThan(0.2); expect(Math.abs(b.min[1] - (atas(n) ? HH.ka : 0)), n).toBeLessThan(0.05); expect(b.min[2], n).toBeGreaterThan(-0.15)
  }
  const py = readFileSync(join(dir, 'tools/blender/build_fasad_haram.py'), 'utf8')
  // badan jembatan (lebar 10,8 m, atap 0,6 m di atas ruang jalannya) muat di bukaan petaknya
  const [, h, y0, y1] = py.match(/KA_JEMBATAN = \{'half': ([\d.]+), 'y0': ([\d.]+), 'y1': ([\d.]+)\}/)!.map(Number)
  expect(h).toBeGreaterThanOrEqual(BRIDGE.half + 0.4); expect(y0).toBeLessThan(KA_Y.upper - 0.6); expect(y1).toBeGreaterThan(KA_Y.upper + BRIDGE.h + 0.6)
})
test('semua dinding luar tertutup penuh tanpa celah dan tumpang tindih, kecuali di balik Gerbang Raja Abdullah', () => {
  const g = GATES.find((q) => q.id === 'abdullah')!, s = gateSpec(g)
  for (const [poly, list] of [[KA_EXT, petakBawah()], [KA_TOP, petakAtas()]] as const) poly.forEach((_, i) => {
    const e = sisi(poly, i), { len, isi } = diSisi(list, e); let z = 0
    for (const { m, t } of isi) { const c = t - lebar(m) / 2; if (c > z + 0.01) { expect(distSeg(...g.pos, ...e)).toBeLessThan(2); expect(c - z).toBeLessThan(2 * (s.half + s.pier)) } else expect(c).toBeCloseTo(z, 4); z = t + lebar(m) / 2 }
    expect(z, `${i}`).toBeCloseTo(len, 3)
  })
})
test('tiap pintu dan jembatan mendapat petaknya sendiri, tepat di tengahnya dan tidak ditarik', () => {
  const f = fasadAbdullah(), o = KA_WALLS.gaps.map((g) => g.o).filter((q) => q.id !== 'gerbang')
  for (const [m, l] of [['ka_pintu', o.filter((q) => q.y0 < 1)], ['ka_jembatan', o.filter((q) => q.y0 > 1)]] as const) {
    expect(f[m]).toHaveLength(l.length)
    for (const q of l) expect(f[m].some((p) => Math.hypot(p.p[0] - q.p[0], p.p[2] - q.p[1]) < 0.05 && Math.abs(p.s![0] - 1) < 1e-6), q.id).toBe(true)
  }
})
test('petaknya menghadap ke luar, dan lengkung serta jendelanya tidak ditarik lebih dari 10%', () => {
  for (const [poly, list] of [[KA_EXT, petakBawah()], [KA_TOP, petakAtas()]] as const) for (const m of list) {
    expect(inPoly(m.p[0] + Math.sin(m.ry!) * 0.3, m.p[2] + Math.cos(m.ry!) * 0.3, poly), `${m.m} ${m.p}`).toBe(false)
    if (!m.m.endsWith('polos') && m.m !== 'ka_tembok') expect(Math.abs(m.s![0] - 1), `${m.m} ${m.p}`).toBeLessThanOrEqual(KA_MELAR + 1e-9)
  }
  for (let len = 0.1; len < 160; len += 0.37) { const l = isiAtas(len); expect(l.reduce((n, [, w]) => n + w, 0)).toBeCloseTo(len, 6); expect(l.map(([m]) => m)).toEqual([...l].reverse().map(([m]) => m)) }
})
test("sisi panjang timur dan barat: dari pojok dekat Ka'bah dua lengkung, gerbang, lima lengkung, gerbang, lalu lima lengkung", () => {
  const pola = 'LLGLLLLLGLLLLL', baca = (i: number, balik: boolean) => { const l = diSisi(petakBawah(), sisi(KA_EXT, i)).isi.map(({ m }) => m.m as KaModName).filter((m) => m === 'ka_gapura' || m === 'ka_lengkung').map((m) => (m === 'ka_gapura' ? 'G' : 'L')); return (balik ? l.reverse() : l).join('') }
  expect(baca(0, true)).toBe(pola); expect(baca(5, false)).toBe(pola)
})

test('muka Gerbang Raja Abdullah: tiga petak lengkung sejajar dengan ketiga pintunya, ukurannya sama dengan skrip pembuatnya', () => {
  const g = GERBANG_ABDULLAH, s = gateSpec(gateById('abdullah')), py = readFileSync(join(dir, 'tools/blender/build_fasad_haram.py'), 'utf8')
  const kg = Object.fromEntries([...py.match(/^KG = \{(.*)\}/m)![1].matchAll(/'(\w+)': (-?[\d.]+)[,}]?/g)].map((m) => [m[1], Number(m[2])]))
  expect(kg).toMatchObject({ half: s.half, pier: s.pier, h: g.h, depan: s.front, dinding: g.dindingZ, petak: g.petak, pintu: KA_GATE.leaf / 2, pintuH: KA_GATE.h, kaki: g.kaki })
  expect(g.petak).toBeCloseTo(KA_GATE.leaf + KA_GATE.pier, 6); expect(g.tiang).toEqual([g.petak / 2, (3 * g.petak) / 2] as never)
  for (const l of [0, 1, 2]) { const b = box(`ka_gerbang_lod${l}`); expect(b.max[0]).toBeGreaterThanOrEqual(s.half + s.pier - 0.01); expect(b.max[0]).toBeLessThan(s.half + s.pier + 0.6); expect(b.max[1]).toBeGreaterThan(KA_Y.top); expect(b.max[1]).toBeLessThanOrEqual(g.h + 0.05) }
})
test('Gerbang Raja Abdullah bisa dilalui di ketiga pintunya; tiangnya padat dan portalnya tidak menabrak menara', () => {
  const g = gateById('abdullah'), f = gateFrame(g), s = gateSpec(g), halang = (x: number, z: number) => { const p = gatePoint(f, x, z); return blockedAt(p[0], 0, p[1]) }
  for (const x of [-8, 0, 8]) for (let z = -5; z <= 9; z += 0.25) expect(halang(x, z), `${x} ${z}`).toBeNull()
  const tiang = padatGerbang(s); expect(tiang).toHaveLength(4)
  for (const [x, z] of tiang) expect(halang(x, z)).toBe('portal gerbang')
  // lebar jalan di antara tiang: kursi roda dan pendampingnya
  expect(GERBANG_ABDULLAH.petak - 2 * GERBANG_ABDULLAH.alas).toBeGreaterThan(6)
  for (const m of MENARA.filter((q) => q.h > 100)) { const dx = m.x - f.x, dz = m.z - f.z, lx = Math.abs(dx * Math.cos(f.ry) - dz * Math.sin(f.ry)); expect(lx - m.w).toBeGreaterThan(s.half + s.pier) }
})

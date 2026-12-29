import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GATES, HH } from '../../config/haram'
import { gateSpec } from '../../config/haramGates'
import { ANNEX, ANNEXES, annexZ } from '../../config/masaaUpper'
import { MEZ15, PINTU_MASAA, PINTU_TIMUR } from '../../config/pintuMasaa'
import { PINTU } from '../../config/pintuFahd'
import { MASAA, toMasaa } from '../../config/world'
import { MS_MELAR, MS_W, fasadMasaa, isiMasaa, petakMasaa, type MsModName, type PetakMs } from './fasadMasaa'

const dir = join(import.meta.dir, '../../../..'), buf = readFileSync(join(dir, 'public/assets/buildings/fasad_haram.glb')), gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const box = (n: string) => { const a = gltf.meshes[gltf.nodes.find((q: { name: string }) => q.name === n).mesh].primitives.map((p: { attributes: Record<string, number> }) => gltf.accessors[p.attributes.POSITION]) as { min: number[]; max: number[] }[]; return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const X1 = MASAA.x1 + 0.5, X0 = MASAA.x0 - 0.5, Z0 = MASAA.marwahZ - 10.5, Z1 = MASAA.safaZ + 10.5
const lebar = (m: PetakMs) => MS_W[m.m as keyof typeof MS_W] * m.s![0]
const timur = () => petakMasaa().filter((m) => m.m !== 'ms_sudut' && m.p[0] === X1 && m.ry === Math.PI / 2).sort((a, b) => a.p[2] - b.p[2])

test("model fasad Mas'a: setinggi 30 m, selebar yang dipakai penataannya, dan bukaannya sama dengan bukaan dindingnya", () => {
  for (const [n, w] of Object.entries(MS_W)) for (const l of [0, 1, 2]) { const b = box(`${n}_lod${l}`); expect(b.max[0] - b.min[0], n).toBeCloseTo(w, 1); expect(Math.abs(b.max[1] - HH.masaa), n).toBeLessThan(0.2) }
  // relungnya tetap di depan garis dinding: dinding polos di belakangnya (Masaa.tsx) tidak menutupinya
  expect(box('ms_lengkung_lod0').min[2]).toBeGreaterThan(-0.15)
  const py = readFileSync(join(dir, 'tools/blender/build_fasad_haram.py'), 'utf8'), g = gateSpec(GATES.find((q) => q.id === 'salam')!)
  expect(py).toContain(`MS_GERBANG = {'half': ${g.half}.0, 'kaki': ${g.spring}, 'puncak': ${g.clear}}; MS_MUKA = {'half': ${(ANNEX.x1 - ANNEX.x0) / 2 - 1.2}, 'h': ${ANNEX.mouthH}.0}; MS_MEZ = (${MEZ15.y}, ${MEZ15.y + MEZ15.h})`)
  expect(PINTU_MASAA.half).toBe(PINTU.half); expect(PINTU_MASAA.h).toBe(PINTU.h); expect(MS_W.ms_gerbang).toBe(2 * (g.half + g.pier)); expect(MS_W.ms_pintu).toBe(2 * PINTU_MASAA.petak)
})
test('isi ruas: tepat sepanjang ruasnya, setangkup, dan lengkungnya tidak ditarik lebih dari 10%', () => {
  for (let len = 0.05; len < 130; len += 0.31) for (const modul of ['ms_lengkung', 'ms_atas'] as const) {
    const l = isiMasaa(len, modul); expect(l.reduce((n, [, w]) => n + w, 0)).toBeCloseTo(len, 6); expect(l.map(([m]) => m)).toEqual([...l].reverse().map(([m]) => m))
    for (const [m, w] of l) if (m === modul) expect(Math.abs(w / MS_W[m] - 1), `${len}`).toBeLessThanOrEqual(MS_MELAR + 1e-9)
  }
})
test('dinding timur: sambung-menyambung tanpa celah dan tumpang tindih, kecuali di balik kedua bangunan naik', () => {
  let z = Z0
  for (const m of timur()) {
    const a = m.p[2] - lebar(m) / 2, k = ANNEXES.map(annexZ).find(([p]) => Math.abs(p - z) < 0.01)
    if (k) { expect(a).toBeCloseTo(k[1], 4); z = k[1] }
    expect(a).toBeCloseTo(z, 4); z = m.p[2] + lebar(m) / 2
  }
  expect(z).toBeCloseTo(Z1, 4)
})
test('tiap pintu dan gerbang di peta mendapat petaknya sendiri, tepat di tengahnya', () => {
  const g = fasadMasaa(); expect(g.ms_pintu.map((m) => m.p[2]).sort()).toEqual(PINTU_TIMUR.map((p) => p.z).sort()); expect(g.ms_mezanin.map((m) => m.p[2])).toEqual([MEZ15.z])
  expect(g.ms_gerbang.map((m) => m.p[2]).sort()).toEqual(GATES.filter((q) => q.on === 'masaa').map((q) => toMasaa(...q.pos)[1]).sort()); for (const n of ['ms_pintu', 'ms_mezanin', 'ms_gerbang'] as const) for (const m of g[n]) expect(m.s![0]).toBe(1)
  expect(g.ms_muka).toHaveLength(2); expect(g.ms_lengkung.length).toBeGreaterThan(40); expect(g.ms_sudut).toHaveLength(8)
})
test('semua petak menghadap ke luar bangunannya', () => {
  const kotak = [[X0, X1, Z0, Z1], ...ANNEXES.map((k) => [ANNEX.x0, ANNEX.x1, ...annexZ(k)])]
  for (const { m, p, ry = 0 } of petakMasaa()) if (m !== 'ms_sudut' && m !== 'ms_kubah' && m !== 'ms_marwah') { const x = p[0] + Math.sin(ry) * 0.5, z = p[2] + Math.cos(ry) * 0.5; expect(kotak.some(([a, b, c, d]) => x > a && x < b && z > c && z < d), `${m} ${p}`).toBe(false) }
})

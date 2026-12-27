import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { hallColumns, HH } from './haram'
import { MENARA, MENARA_W, diMenara } from './menaraHaram'
import { HARAM_NAV } from '../data/haramNav'
import { distSeg } from './haram'

const buf = readFileSync(join(import.meta.dir, '../../../public/assets/buildings/fasad_haram.glb')), gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const kotak = (n: string) => { const a = gltf.meshes[gltf.nodes.find((q: { name: string }) => q.name === n).mesh].primitives.map((p: { attributes: Record<string, number> }) => gltf.accessors[p.attributes.POSITION]); return { min: Math.min(...a.map((x: { min: number[] }) => x.min[1])), max: Math.max(...a.map((x: { max: number[] }) => x.max[1])), x: Math.max(...a.map((x: { max: number[] }) => x.max[0])) } }

test('tiga belas menara: tingginya dari peta, modelnya mulai tepat di atap dan alasnya sampai tanah', () => {
  expect(MENARA).toHaveLength(13); expect(MENARA.filter((m) => m.h === 137.5)).toHaveLength(4)
  for (const l of [0, 1, 2]) {
    let k = kotak(`menara_hr89_lod${l}`); expect(k.max).toBeGreaterThan(88.5); expect(k.max).toBeLessThan(89.3); expect(k.min).toBeCloseTo(HH.main, 2)
    k = kotak(`menara_hr137_lod${l}`); expect(k.max).toBeGreaterThan(136.8); expect(k.max).toBeLessThan(137.8); expect(k.min).toBeCloseTo(HH.ka, 2)
    k = kotak(`menara_alas89_lod${l}`); expect([k.min, +k.max.toFixed(2)]).toEqual([0, HH.main]); expect(k.x).toBeLessThan(MENARA_W.kecil + 0.12)
  }
})
test('menara di dalam garis dinding tidak lagi menelan tiang dan jalur ruang salat', () => {
  const umrah = MENARA.find((m) => m.x === -165)!; expect(umrah.alas).toBe(false); expect(diMenara(umrah.x, umrah.z, 0)).toBe(false); expect(diMenara(umrah.x, umrah.z, HH.main)).toBe(true)
  expect(MENARA.filter((m) => m.h < 100 && m.alas).length).toBeLessThanOrEqual(3)
  // hanya tiga tiang di alas menara selatan Gerbang Raja Fahd, yang memang menonjol ke luar dinding
  expect(hallColumns().filter(([x, z]) => diMenara(x, z, 0))).toHaveLength(3)
  // semua jalur di atap lewat di luar badannya
  const node = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
  for (const e of HARAM_NAV.edges) { const a = node.get(e.a)!, b = node.get(e.b)!; if (a.floor === 3 && b.floor === 3) for (const m of MENARA) if (distSeg(m.x, m.z, a.pos, b.pos) < 9) for (let i = 0; i <= 40; i++) expect([e.a, e.b, diMenara(a.pos[0] + ((b.pos[0] - a.pos[0]) * i) / 40, a.pos[1] + ((b.pos[1] - a.pos[1]) * i) / 40, HH.main, 0.4)]).toEqual([e.a, e.b, false]) }
})

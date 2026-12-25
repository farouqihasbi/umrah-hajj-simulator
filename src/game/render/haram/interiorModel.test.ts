import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DOME_BAY, FAHD } from '../../config/haram'
import { DECOR } from '../../data/haramDecor'
import { ATAS, KACA, LORONG, SEKAT, SIGN, TONGGAK } from '../../data/haramInterior'
import { UPPER_Y } from '../../data/interior'
import { INTERIOR_LOD, INTERIOR_MODULES, type InteriorModName } from './interiorModules'

const root = join(import.meta.dir, '../../../..')
const buf = readFileSync(join(root, 'public/assets/buildings/interior_haram.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
type Prim = { indices: number; material: number; attributes: Record<string, number> }
const prims = (name: string): Prim[] => gltf.meshes[gltf.nodes.find((n: { name: string }) => n.name === name).mesh].primitives
const tris = (name: string) => prims(name).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (name: string) => { const a = prims(name).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const param = JSON.parse(readFileSync(join(root, 'tools/rhino/interior.json'), 'utf8')).modul
const NAMES = Object.keys(INTERIOR_MODULES) as InteriorModName[]

test('tiap modul interior punya tiga tingkat detail, hemat segitiga, dan muat di bola pembungkusnya', () => {
  for (const n of NAMES) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), m = INTERIOR_MODULES[n]
    // sisi dalam kubah benda besar yang hanya ada tiga buah; modul lain berulang ratusan kali
    expect(t[0], n).toBeLessThanOrEqual(n === 'ih_kubah' ? 4000 : 3000)
    if (INTERIOR_LOD.includes(n)) { expect(t[1], n).toBeLessThan(t[0] * 0.45); expect(t[2], n).toBeLessThan(t[1] * 0.45) }
    else { expect(t[0], n).toBeLessThanOrEqual(100); expect(t[1]).toBe(t[0]); expect(t[2]).toBe(t[0]) }
    for (const l of [0, 1, 2]) {
      const b = box(`${n}_lod${l}`)
      expect(Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - m.cy, m.cy - b.min[1]), Math.max(-b.min[2], b.max[2])), `${n} lod${l}`).toBeLessThanOrEqual(m.r + 0.6)
    }
    expect(m.lod[0]).toBeLessThan(m.lod[1]); expect(m.far!).toBeGreaterThan(m.lod[1])
  }
})

test('ukuran modul cocok dengan kisi tiang 9 m, tinggi plafon, dan ukuran di tools/rhino/interior.json', () => {
  const r = box('ih_riwaq_lod0'), p = box('ih_plafon_lod0'), l = box('ih_lorong_lod0'), k = box('ih_kapital_lod0'), c = box('ih_lampu_lod0')
  expect(param.riwaq.bentang).toBe(DECOR.grid); expect(param.plafon.bentang).toBe(DECOR.grid); expect(param.lorong.bentang).toBe(LORONG.span)
  // lengkungan riwaq: selebar satu petak, mulai di awal lengkung, sampai plafon
  expect(r.max[0] - r.min[0]).toBeCloseTo(DECOR.grid, 2); expect(r.min[1]).toBeCloseTo(param.riwaq.awal, 2); expect(r.max[1]).toBeCloseTo(param.riwaq.tinggi, 2); expect(r.max[2]).toBeCloseTo(param.riwaq.sayap, 2)
  // plafon berpanel mengisi bukaan di antara balok (dua balok selebar `sayap` mengambil sisanya), tepat di bawah plafon
  expect(p.max[0] - p.min[0]).toBeCloseTo(DECOR.grid - 2 * param.plafon.sayap - 0.04, 2); expect(p.max[1]).toBeLessThanOrEqual(param.plafon.tinggi); expect(p.min[1]).toBeGreaterThan(param.plafon.tinggi - param.plafon.dalam - 0.5)
  // modul sayap Raja Fahd: bentang 5 m, awal lengkung dan tinggi sama dengan modul 9 m supaya kapital dan plafon datarnya bertemu
  const r5 = box('ih_riwaq5_lod0'), p5 = box('ih_plafon5_lod0')
  expect(param.riwaq5.bentang).toBe(FAHD.step); expect(param.plafon5.bentang).toBe(FAHD.step); expect(param.riwaq5.awal).toBe(param.kapital.awal); expect(param.riwaq5.tinggi).toBe(param.riwaq.tinggi)
  expect(r5.max[0] - r5.min[0]).toBeCloseTo(FAHD.step, 2); expect(r5.min[1]).toBeCloseTo(param.riwaq5.awal, 2); expect(r5.max[1]).toBeCloseTo(param.riwaq5.tinggi, 2); expect(r5.max[2]).toBeCloseTo(param.riwaq5.sayap, 2)
  expect(p5.max[0] - p5.min[0]).toBeCloseTo(FAHD.step - 2 * param.plafon5.sayap - 0.04, 2); expect(p5.max[1]).toBeLessThanOrEqual(param.plafon5.tinggi)
  // lengkung lorong berdiri dari lantai sampai plafon; pilarnya selebar LORONG.pier
  expect(l.min[1]).toBeCloseTo(0, 2); expect(l.max[1]).toBeCloseTo(param.lorong.tinggi, 2); expect(param.lorong.kaki * 2).toBe(LORONG.pier); expect(param.lorong.tebal).toBe(LORONG.depth)
  expect(l.max[0]).toBeGreaterThan(LORONG.span / 2); expect(l.max[0]).toBeLessThan(LORONG.span / 2 + 0.3)
  // kepala tiang: papan atasnya persegi, balok dudukan dan pilasternya naik di sambungan lengkungan dan berhenti di bawah pelipit
  const cap = param.kapital
  for (const l of [0, 1, 2]) { const b = box(`ih_kapital_lod${l}`); for (const i of [0, 2]) { expect(b.max[i]).toBeCloseTo(cap.sayap, 1); expect(b.min[i]).toBeCloseTo(-cap.sayap, 1) } }
  expect(k.max[1]).toBeCloseTo(cap.pelipit, 2); expect(cap.pelipit).toBeLessThan(param.riwaq.pelipit); expect(cap.pelipit).toBeLessThan(param.riwaq5.pelipit); expect(cap.pelipit + ATAS.spring - ATAS.spring0).toBeLessThan(param.riwaq5a.pelipit)
  // pilaster lebih menonjol daripada dinding lengkungan sayap dan lebih sempit daripada dudukan; dudukan muat di atas papan
  expect(cap.gantung).toBeGreaterThan(param.riwaq5.tebal / 2); expect(cap.tebal / 2).toBeGreaterThan(cap.gantung); expect(cap.tebal / 2).toBeLessThan(cap.sayap)
  // lampu gantung tergantung dari titik asal ke bawah
  expect(c.max[1]).toBeCloseTo(0, 2); expect(c.min[1]).toBeCloseTo(-param.lampu.gantung, 2)
})

test('lantai atas sayap Raja Fahd: lengkung setinggi ruangnya, dan sisi dalam kubah muat di petak tiga modul dengan tambur 32 jendela', () => {
  const a = box('ih_riwaq5a_lod0'), k = box('ih_kubah_lod0'), h = DECOR.ceil2 - UPPER_Y
  expect(ATAS.h).toBeCloseTo(h, 6); expect(param.riwaq5a.tinggi).toBeCloseTo(h, 6); expect(param.riwaq5a.bentang).toBe(FAHD.step)
  expect(param.riwaq5a.awal).toBe(ATAS.spring); expect(param.kapital.awal).toBe(ATAS.spring0); expect(param.riwaq5a.kaki).toBe(param.riwaq5.kaki)
  expect(a.max[0] - a.min[0]).toBeCloseTo(FAHD.step, 2); expect(a.min[1]).toBeCloseTo(ATAS.spring, 2); expect(a.max[1]).toBeCloseTo(h, 2)
  // kubah: bukaan persegi selebar petak kubah, berdiri di plafon (y = 0), puncak 10 m di atasnya
  expect(param.kubah.bentang).toBe(2 * DOME_BAY); expect(param.kubah.lengan).toBe(ATAS.domeWindows); expect(param.kubah.awal).toBe(ATAS.domeDrum); expect(param.kubah.puncak).toBe(ATAS.domeTop)
  expect(k.max[0] - k.min[0]).toBeCloseTo(2 * DOME_BAY, 2); expect(k.max[2] - k.min[2]).toBeCloseTo(2 * DOME_BAY, 2); expect(k.min[1]).toBeCloseTo(0, 2); expect(k.max[1]).toBeCloseTo(ATAS.domeTop, 1)
  // sisi dalam kubah lebih kecil daripada kubah atap di luarnya (jari-jari FAHD.domeR)
  expect(param.kubah.bentang / 2 - param.kubah.sayap).toBeLessThan(FAHD.domeR)
  // jendela tambur: 32 buah, dihitung dari keluaran Rhino (delapan per seperempat lingkaran)
  const out = JSON.parse(readFileSync(join(root, 'tools/rhino/out/interior_kubah.json'), 'utf8'))
  expect(out.lod[0].filter((q: { n: string; b: string }) => q.n === 'kaca' && q.b === 'cahaya').length * 4).toBe(ATAS.domeWindows)
})

test('kepala tiang: ceruknya lubang sungguhan di tingkat terdekat, bertekstur di tingkat jauh, dan emasnya hanya garis tipis', () => {
  const out = JSON.parse(readFileSync(join(root, 'tools/rhino/out/interior_kapital.json'), 'utf8')) as { lod: { n: string; b: string; uv: string; p: number[] }[][] }
  // tiap ceruk tiga permukaan (muka, tebal, dinding belakang) di dua sisi seperempat modul
  expect(out.lod[0].filter((q) => q.n === 'ceruk').length).toBe((param.kapital.sel / 2) * 2 * 3)
  for (const l of [1, 2]) expect(out.lod[l].some((q) => q.uv === 'ceruk')).toBe(true)
  for (const l of out.lod) for (const q of l.filter((k) => k.uv === 'emas')) { const y = q.p.filter((_, i) => i % 3 === 1); expect(Math.max(...y) - Math.min(...y)).toBeLessThan(600) }
})

test('benda kecil cocok dengan ukuran tabrakan dan penataannya', () => {
  const s = box('ih_sekat_lod0'), g = box('ih_kaca_lod0'), t = box('ih_tonggak_lod0'), b = box('ih_papan_lod0')
  expect(s.max[0] - s.min[0]).toBeGreaterThanOrEqual(SEKAT.w); expect(s.max[0] - s.min[0]).toBeLessThan(SEKAT.w + SEKAT.gap); expect(s.max[1]).toBeCloseTo(SEKAT.h, 1); expect(s.min[1]).toBeGreaterThanOrEqual(-0.001)
  expect(g.max[0] - g.min[0]).toBeLessThanOrEqual(KACA.w + 0.01); expect(g.max[1]).toBeCloseTo(KACA.h, 1)
  expect(t.max[1]).toBeCloseTo(TONGGAK.h, 1); expect(Math.max(t.max[0], t.max[2])).toBeLessThanOrEqual(TONGGAK.r + 0.08)
  // bingkai papan sedikit lebih besar dari bidang tulisan, dan batang gantungnya naik ke arah plafon
  expect(b.max[0] - b.min[0]).toBeGreaterThan(SIGN.w - 0.01); expect(b.max[0] - b.min[0]).toBeLessThan(SIGN.w + 0.4); expect(b.max[1]).toBeGreaterThan(SIGN.h / 2 + 3)
})

test('cahaya statis di-bake: modul arsitektur membawa warna titik, lantai dan karpet punya tekstur sendiri, tanpa tulisan ayat', () => {
  for (const n of ['ih_riwaq', 'ih_lorong', 'ih_kapital', 'ih_plafon']) for (const l of [0, 1, 2]) for (const p of prims(`${n}_lod${l}`)) expect(p.attributes.COLOR_0, `${n} lod${l}`).toBeDefined()
  const mats = gltf.materials.map((m: { name: string }) => m.name)
  for (const m of ['marmer', 'ornamen', 'cahaya', 'panel', 'karpet', 'kaca', 'lantai']) expect(mats).toContain(m)
  for (const m of ['karpet', 'lantai']) expect(gltf.materials.find((x: { name: string }) => x.name === m).pbrMetallicRoughness.baseColorTexture).toBeDefined()
  // atlas dan tekstur dibuat oleh skrip (pola geometris); tidak ada berkas kaligrafi yang dimuat
  const script = readFileSync(join(root, 'tools/blender/build_interior_haram.py'), 'utf8')
  expect(/kaligraf|ayat/i.test(script.replace(/#.*$/gm, ''))).toBe(false)
  // tiga set tekstur (atlas ornamen, karpet, lantai), masing-masing warna, normal dan ORM
  expect(gltf.images.length).toBeLessThanOrEqual(9); for (const i of gltf.images as { name: string; mimeType: string }[]) { expect(/^(atlas|karpet|lantai)_interior_(warna|normal|orm)$/.test(i.name), i.name).toBe(true); expect(i.mimeType).toBe('image/webp') }
})

test('berkas dikompres meshopt dan kecil; tidak ikut muatan awal (dimuat saat pemain mendekati masjid)', () => {
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression'); expect(buf.length).toBeLessThan(700 * 1024)
  const src = (f: string) => readFileSync(join(root, 'src/game/render', f), 'utf8')
  // tidak dipramuat: tidak ada useGLTF.preload untuk berkas interior, dan komponennya dibungkus Suspense dengan lantai polos sebagai pengganti
  for (const f of ['haram/Interior.tsx', 'haram/InstLod.tsx', 'Haram.tsx']) expect(/preload\(\s*INTERIOR_URL/.test(src(f)), f).toBe(false)
  expect(src('haram/Interior.tsx')).toContain('<Suspense'); expect(src('haram/Interior.tsx')).toContain('activeZones(')
})

test('modul berasal dari Rhino: keluaran tools/rhino/out/ dibuat dari ukuran di interior.json', () => {
  for (const [modul, p] of Object.entries(param) as [string, Record<string, number>][]) {
    const f = join(root, 'tools/rhino/out', `interior_${modul}.json`)
    expect(existsSync(f), `${modul}: jalankan tools/rhino/jalankan_interior.py`).toBe(true)
    const out = JSON.parse(readFileSync(f, 'utf8'))
    for (const [k, v] of Object.entries(p)) expect(out.param[k], `${modul}.${k}`).toBe(v)
    expect(out.lod.length).toBe(3); for (const l of out.lod) expect(l.length).toBeGreaterThan(0)
  }
})

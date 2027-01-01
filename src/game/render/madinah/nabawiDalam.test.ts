import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CHAMBER, DAKKA_BOX, MIMBAR_BOX, MQ, MUKABBARIYAH, NB_BAY, OT_BAY, RAWDAH, type Pt } from '../../config/madinah'
import { PLAYER } from '../../config/world'
import { stepsFor } from '../../data/madinahMission'
import { MIHRABS, PILLARS } from '../../data/nabawiOld'
import { newMission, stepMission } from '../../logic/mission'
import { DOME_SPAN } from './domes'
import { NABAWI_DALAM_MODULES, mukabbariyahPosts, nabawiDalamMods, namePlaques, nearNabawi, type NabawiDalamModName } from './nabawiDalamModules'
import * as N from './nabawiModules'

const root = join(import.meta.dir, '../../../..'), buf = readFileSync(join(root, 'public/assets/buildings/nabawi_dalam.glb')), g = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
type Prim = { indices: number; attributes: { POSITION: number } }
const prims = (n: string) => g.meshes[g.nodes.find((o: { name: string }) => o.name === n).mesh].primitives as Prim[]
const tris = (n: string) => prims(n).reduce((s, p) => s + g.accessors[p.indices].count / 3, 0)
const box = (n: string) => { const a = prims(n).map((p) => g.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const names = Object.keys(NABAWI_DALAM_MODULES) as NabawiDalamModName[], mods = nabawiDalamMods(), P = JSON.parse(readFileSync(join(root, 'tools/rhino/interior.json'), 'utf8')).modul

test('tiap modul interior Nabawi punya tiga tingkat detail yang makin ringan, muat di bola pembungkusnya, dan terpasang', () => {
  for (const n of names) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), b = box(`${n}_lod0`), m = NABAWI_DALAM_MODULES[n]
    expect(t[0], n).toBeLessThanOrEqual(30000); expect(t[1], n).toBeLessThanOrEqual(t[0]); expect(t[2], n).toBeLessThanOrEqual(t[1]); expect(mods[n].length, n).toBeGreaterThan(0)
    const far = Math.max(...[b.min[0], b.max[0]].flatMap((x) => [b.min[1], b.max[1]].flatMap((y) => [b.min[2], b.max[2]].map((z) => Math.hypot(x, y - m.cy, z)))))
    expect(far, n).toBeLessThanOrEqual(m.r + 1.5)
  }
  // modul yang dipakai ribuan kali harus sangat ringan dari jauh
  for (const n of ['nd_tiang', 'nd_lengkung', 'nd_plafon'] as const) expect(tris(`${n}_lod2`), n).toBeLessThan(100)
  expect(buf.length).toBeLessThan(2e6)
})
test('parameter Rhino memakai kisi, awal lengkung dan tinggi ruang yang sama dengan permainan', () => {
  expect([P.nd_lengkung.bentang, P.nd_plafon.bentang]).toEqual([NB_BAY, NB_BAY]); expect(P.nd_kubah_geser.bentang).toBe(DOME_SPAN * NB_BAY)
  for (const n of ['nd_tiang', 'nd_tiang_lama', 'nd_tiang_raudhah', 'nd_lengkung', 'nd_lengkung_lama', 'nd_kubah_lama', 'nd_kisi', 'nd_kisi_selatan', 'nd_kiblat']) expect(P[n].awal, n).toBe(MQ.spring)
  expect([P.nd_lengkung.tinggi, P.nd_plafon.tinggi]).toEqual([MQ.ceil, MQ.ceil]); expect([P.nd_lengkung.sayap, P.nd_lengkung.dalam]).toEqual([P.nd_plafon.sayap, P.nd_plafon.dalam])
  expect([P.nd_lengkung_lama.bentang, P.nd_kisi.bentang, P.nd_balok.bentang]).toEqual([OT_BAY.z, OT_BAY.z, OT_BAY.z]); expect(P.nd_lengkung_lama.tinggi).toBe(OT_BAY.ceil)
  // kubah Utsmani bertemu lengkungnya: setengah bukaan dan puncaknya sama, dan seluruhnya di bawah atap
  expect(P.nd_kubah_lama.bentang).toBeCloseTo(OT_BAY.z - 2 * P.nd_lengkung_lama.kaki, 6); for (const n of ['nd_kubah_lama', 'nd_kisi', 'nd_kisi_selatan']) expect(P[n].puncak, n).toBe(P.nd_lengkung_lama.puncak)
  expect(box('nd_kubah_lama_lod0').max[1]).toBeLessThan(MQ.roof); expect(MQ.ceil + box('nd_kubah_geser_lod0').max[1]).toBeLessThan(16.65)
  // gelang kuningan tiang lama 2,50 m (sumber tertulis)
  expect([P.nd_tiang_lama.pelipit, P.nd_tiang_raudhah.pelipit]).toEqual([2.5, 2.5])
})
test('tiang, lengkung dan petak: semua tiang terpakai, tiang bernama berlapis marmer Raudhah, dua belas petak pagar menghadap ke luar', () => {
  expect(mods.nd_tiang.length).toBe(N.saudiColumns().length + 3 * N.simpulKelompok().length); expect(mods.nd_tiang_lama.length + mods.nd_tiang_raudhah.length).toBe(N.ottomanColumns().length)
  for (const p of PILLARS) expect(mods.nd_tiang_raudhah.some((m) => Math.hypot(m.p[0] - p.p[0], m.p[2] - p.p[1]) < 0.01), p.id).toBe(true)
  const kisi = [...mods.nd_kisi, ...mods.nd_kisi_selatan]; expect(kisi.length).toBe(12); expect(mods.nd_kisi_selatan.every((m) => m.p[2] === CHAMBER.z1)).toBe(true)
  const cx = (CHAMBER.x0 + CHAMBER.x1) / 2, cz = (CHAMBER.z0 + CHAMBER.z1) / 2
  for (const m of kisi) { const ry = m.ry ?? 0, d = Math.sin(ry) * (m.p[0] - cx) + Math.cos(ry) * (m.p[2] - cz); expect(d).toBeGreaterThan(7) }
  // tidak ada lampu, balok atau kubah di dalam pagar kamar makam
  for (const n of ['nd_kubah_lama', 'nd_lampu_lama', 'nd_balok', 'nd_langit_lama'] as const) for (const m of mods[n]) expect(m.p[0] > CHAMBER.x0 - 0.1 && m.p[0] < CHAMBER.x1 + 0.1 && m.p[2] > CHAMBER.z0 - 0.1 && m.p[2] < CHAMBER.z1 + 0.1, n).toBe(false)
})
test('mihrab dan mimbar menghadap jamaah di utara; kisah dan ayat tidak digambar: bidangnya kosong bertanda', () => {
  for (const n of ['nd_mihrab_nabawi', 'nd_mihrab_sulaimani', 'nd_mihrab_utsmani', 'nd_mimbar'] as const) expect(mods[n].map((m) => m.ry), n).toEqual([Math.PI])
  // tapak mimbar di permainan memuat modelnya (model diputar 180 derajat)
  const b = box('nd_mimbar_lod0'), [m] = mods.nd_mimbar
  expect(m.p[2] - b.max[2]).toBeGreaterThan(MIMBAR_BOX.z0 - 0.25); expect(m.p[0] + b.max[0]).toBeLessThan(MIMBAR_BOX.x1 + 0.1); expect(MIMBAR_BOX.z0).toBeGreaterThan(RAWDAH.z0)
  const src = readFileSync(join(root, 'tools/blender/build_nabawi_dalam.py'), 'utf8'); expect(src).toContain('perlu aset kaligrafi'); expect(/[\u0600-\u06ff]/.test(src)).toBe(false)
})
test('mukabbariyah dan Dakkat al-Aghawat berdiri di antara tiang, tidak menimpa tiang, mimbar, pagar, atau wadah Zamzam', () => {
  const cols = N.ottomanColumns()
  for (const [x, z] of mukabbariyahPosts()) expect(cols.some((c) => Math.hypot(c[0] - x, c[1] - z) < 0.9)).toBe(false)
  expect(MUKABBARIYAH[1] + 1.7).toBeLessThan(MIMBAR_BOX.z0 - 3)
  for (const [x, z] of [...cols, ...N.ZAMZAM]) expect(x > DAKKA_BOX.x0 - 0.5 && x < DAKKA_BOX.x1 + 0.5 && z > DAKKA_BOX.z0 - 0.5 && z < DAKKA_BOX.z1 + 0.5).toBe(false)
  expect(CHAMBER.z0 - DAKKA_BOX.z1).toBeGreaterThan(3)
})
test('pejalan yang mengikuti pembimbing menyelesaikan misi Nabawi tanpa menyentuh tiang, dinding, mimbar, mihrab, pagar, atau pelataran', () => {
  const r = PLAYER.radius, saudi = N.saudiColumns(), ot = N.ottomanColumns(), walls = N.wallSolids(), kotak = [CHAMBER, MIMBAR_BOX, DAKKA_BOX, ...MIHRABS.map((m) => ({ x0: m.p[0] - 2, x1: m.p[0] + 2, z0: m.p[1] - 0.8, z1: m.p[1] + 0.8 }))]
  const touch = (x: number, z: number) => saudi.some((c) => Math.hypot(c[0] - x, c[1] - z) < 0.7 + r) ? 'tiang' : N.simpulKelompok().some((c) => Math.hypot(c[0] - x, c[1] - z) < N.KELOMPOK.r + r) ? 'tiang kelompok' : ot.some((c) => Math.hypot(c[0] - x, c[1] - z) < 0.5 + r) ? 'tiang lama' : mukabbariyahPosts().some((c) => Math.hypot(c[0] - x, c[1] - z) < 0.3 + r) ? 'mukabbariyah'
    : kotak.some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) ? 'perabot' : walls.some(({ a, b }) => Math.abs(x - (a[0] + b[0]) / 2) < Math.max(1.5, Math.abs(b[0] - a[0])) / 2 + r && Math.abs(z - (a[1] + b[1]) / 2) < Math.max(1.5, Math.abs(b[1] - a[1])) / 2 + r) ? 'dinding' : null
  for (const female of [false, true]) {
    const steps = stepsFor('nabawi', female)!, mulai = steps.findIndex((s) => s.id === 'salam'), akhir = steps.findIndex((s) => s.id === 'baqigate')
    let st = { ...newMission(), index: mulai, zone: 'city' } as ReturnType<typeof newMission> & { zone: string }, [x, z] = steps[mulai].route![0] as Pt, n = 0
    while (st.index <= akhir && !st.done && n++ < 40000) {
      const t = stepMission(st, steps, 'city', x, z, 1, true, {}); st = t.state as typeof st; if (!t.goal || t.near) continue
      const d = Math.max(0.05, t.dist); x += ((t.goal[0] - x) / d) * 0.05; z += ((t.goal[1] - z) / d) * 0.05
      const kena = touch(x, z); if (kena) throw new Error(`menabrak ${kena} di ${x.toFixed(1)}, ${z.toFixed(1)} (langkah ${steps[st.index]?.id})`)
    }
    expect(st.index > akhir || st.done).toBe(true)
  }
})
test('ruang di bawah kubah geser, lampu tiang dan dinding dalam memakai bahan yang diatur siang dan malam', () => {
  expect(g.materials.map((m: { name: string }) => m.name).sort()).toEqual(['cahaya', 'dalam', 'jendela', 'raudhah'])
  const b = box('nd_ruang_kubah_lod0'); expect(box('nd_kubah_geser_lod0').min[1]).toBeGreaterThan(b.max[1] - 0.05); expect(b.max[0]).toBeLessThan((DOME_SPAN * NB_BAY) / 2); expect(b.min[1]).toBeGreaterThan(-0.5)      // ruang jendelanya di dalam kotak kubah luar
  expect(mods.nd_dinding).toEqual(N.nabawiWalls()); const d = box('nd_dinding_lod0'); expect(d.max[2]).toBeLessThan(-0.75); expect(d.min[2]).toBeGreaterThan(-1)      // menempel di sisi dalam dinding setebal 1,5 m
  // balok, pilar dan lampu kotaknya di atas kepala jamaah: tidak mengubah tabrakan tiang
  expect(box('nd_tiang_lod0').max[1]).toBeLessThan(MQ.ceil)
})
test('interior baru diunduh saat pemain mendekati masjid', () => {
  expect(nearNabawi(16, -44)).toBe(true); expect(nearNabawi(0, 20)).toBe(true); expect(nearNabawi(640, 3100)).toBe(false)
})

test('gapura Raudhah berdiri di tengah petak pada garis kiblat Raudhah, tiangnya merapat ke tiang marmer sehingga lorongnya tetap terbuka', async () => {
  const { nabawiDalamMods } = await import('./nabawiDalamModules'), { RAWDAH, OT_BAY } = await import('../../config/madinah'), { MIHRABS } = await import('../../data/nabawiOld')
  const g = nabawiDalamMods().nd_gapura, kolom = [...nabawiDalamMods().nd_tiang_raudhah, ...nabawiDalamMods().nd_tiang_lama].map((m) => [m.p[0], m.p[2]])
  // dua di timur Mihrab Nabawi, dan satu di tiap sisi Mihrab Sulaimani
  expect(g.length).toBe(4); const sul = MIHRABS.find((h) => h.id === 'sulaimani')!; expect(g.filter((m) => Math.abs(Math.abs(m.p[0] - sul.p[0]) - OT_BAY.x) < 0.01).length).toBe(2)
  for (const m of g) {
    expect(m.p[2]).toBe(RAWDAH.z1); expect(Math.abs(((m.p[0] - RAWDAH.x0) / OT_BAY.x) % 1)).toBeCloseTo(0.5, 6)
    // setengah jarak tiang gapura 1,78 m (build_nabawi_dalam.py): tiap tiangnya kurang dari 1 m dari sebuah tiang marmer
    for (const s of [-1.78, 1.78]) expect(Math.min(...kolom.map(([x, z]) => Math.hypot(x - m.p[0] - s, z - m.p[2])))).toBeLessThan(1)
    for (const h of MIHRABS) expect(Math.abs(h.p[0] - m.p[0]) > 3 || Math.abs(h.p[1] - m.p[2]) > 3).toBe(true)
  }
})

test('rak mushaf Raudhah tidak memotong rute misi Masjid Nabawi, tidak menimpa mihrab, mimbar atau tiang, dan satu berdiri di bawah gapura timur', async () => {
  const C = await import('../../config/madinah'), { RAWDAH, OT_BAY, MIMBAR_BOX } = C, RAUDHAH_SHELVES = [...C.RAUDHAH_SHELVES, ...C.RAUDHAH_WOOD_SHELVES, ...C.CHAMBER_SHELVES], { NABAWI_STEPS } = await import('../../data/madinahMission'), { MIHRABS } = await import('../../data/nabawiOld'), { nabawiDalamMods } = await import('./nabawiDalamModules'), N = await import('./nabawiModules')
  expect(RAUDHAH_SHELVES.length).toBe(7); expect(nabawiDalamMods().nd_rak.length).toBe(5); for (const r of C.CHAMBER_SHELVES) expect(r.z1).toBeLessThan(C.CHAMBER.z0); expect(nabawiDalamMods().nd_rak_kayu.length).toBe(2); expect(nabawiDalamMods().nd_kipas.length).toBeGreaterThan(5); expect(nabawiDalamMods().nd_kipas.length).toBeLessThan(20)
  // badan pemain 0,4 m ditambah kelonggaran 0,3 m
  const kena = (x: number, z: number) => RAUDHAH_SHELVES.some((r) => x > r.x0 - 0.7 && x < r.x1 + 0.7 && z > r.z0 - 0.7 && z < r.z1 + 0.7)
  let dari: Pt | null = null
  for (const s of NABAWI_STEPS) {
    if (s.zone !== 'city') { dari = null; continue }
    const jalur: Pt[] = [...(dari ? [dari] : []), ...(s.route as Pt[])]
    for (let k = 1; k < jalur.length; k++) { const [a, b] = [jalur[k - 1], jalur[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4); for (let i = 0; i <= n; i++) expect(kena(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n), s.id).toBe(false) }
    dari = jalur.at(-1)!
  }
  for (const r of RAUDHAH_SHELVES) {
    for (const h of MIHRABS) expect(h.p[0] < r.x0 - 2 || h.p[0] > r.x1 + 2 || Math.abs(h.p[1] - r.z0) > 1.5).toBe(true)
    expect(r.x1 < MIMBAR_BOX.x0 || r.x0 > MIMBAR_BOX.x1).toBe(true)
    for (const [x, z] of N.ottomanColumns()) expect(x < r.x0 - 0.5 || x > r.x1 + 0.5 || Math.abs(z - (r.z0 + r.z1) / 2) > 0.8).toBe(true)
  }
  expect(nabawiDalamMods().nd_gapura.some((g) => Math.abs(g.p[0] - (RAWDAH.x0 + 3.5 * OT_BAY.x)) < 0.01)).toBe(true)
})

test('lapisan dinding barat dan timur bagian Utsmani tidak menutup pintu, tidak memotong rute misi Nabawi, dan pintu kayu serta jamnya menempel di lapisan itu', async () => {
  const { sidePanels, SIDE_FACE, OLD_DOOR_Z, nabawiDalamMods } = await import('./nabawiDalamModules'), C = await import('../../config/madinah'), { NABAWI_STEPS } = await import('../../data/madinahMission'), N = await import('./nabawiModules')
  const { barat, timur } = sidePanels(), M = C.MQ, sempit = (x: number) => C.MOSQUE_WALLS.find((s) => s.a[0] === x && s.b[0] === x)!.gates
  expect(barat.length).toBeGreaterThan(5); expect(timur.length).toBeGreaterThan(5)
  const kotak = [...barat, ...timur].map((m) => ({ x: m.p[0], z0: m.p[2] - (m.s![0] * 5.33) / 2, z1: m.p[2] + (m.s![0] * 5.33) / 2 }))
  for (const [sisi, x] of [[barat, M.oldX0], [timur, M.oldX1]] as const) for (const m of sisi) for (const g of sempit(x)) expect(Math.abs(m.p[2] - g) - (m.s![0] * 5.33) / 2).toBeGreaterThan(N.OTTOMAN_DOOR - 0.05)
  for (const s of NABAWI_STEPS) {
    if (s.zone !== 'city') continue
    const jalur = s.route as Pt[]
    for (let k = 1; k < jalur.length; k++) { const [a, b] = [jalur[k - 1], jalur[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; expect(kotak.some((r) => Math.abs(x - r.x) < 0.8 && z > r.z0 - 0.4 && z < r.z1 + 0.4), s.id).toBe(false) } }
  }
  const [d] = nabawiDalamMods().nd_pintu_lama
  expect(d.p[0]).toBeCloseTo(M.oldX0 + SIDE_FACE, 6); expect(barat.some((m) => Math.abs(m.p[2] - OLD_DOOR_Z) < 0.01)).toBe(true); expect(nabawiDalamMods().nd_kiblat.length).toBeGreaterThan(barat.length + timur.length)
})
test('ukiran Raudhah: timbul dan tembus hanya di jarak dekat, dan papan nama tidak menutup mihrab atau saling menimpa', () => {
  // kepala tiang berikal, mahkota dan bilah kerawang, pagar mimbar: ada di detail penuh, hilang di kejauhan supaya bebannya tidak naik
  for (const [n, dekat, sedang] of [['nd_mihrab_nabawi', 4000, 700], ['nd_mihrab_sulaimani', 4000, 700], ['nd_mihrab_utsmani', 1500, 800], ['nd_lampu_lama', 2000, 520], ['nd_dakka', 6000, 1200], ['nd_mimbar', 3500, 1100], ['nd_tiang_lama', 1300, 500], ['nd_tiang_raudhah', 1400, 500], ['nd_balok', 200, 70]] as const) { expect(tris(`${n}_lod0`), n).toBeGreaterThan(dekat); expect(tris(`${n}_lod1`), n).toBeLessThan(sedang) }
  // daun dan ikal kepala tiang menonjol dari batangnya
  for (const n of ['nd_tiang_lama_lod0', 'nd_tiang_raudhah_lod0']) expect(box(n).max[0], n).toBeGreaterThan(0.41)
  const L = namePlaques(), mih = MIHRABS; expect(L.length).toBe(MIHRABS.length + PILLARS.length)
  for (const m of mih) for (const h of L) if (h.p[2] > m.p[1] - 8 && h.p[2] < m.p[1]) expect(Math.abs(h.p[0] - m.p[0]) - h.w / 2, `${h.id} di depan ${m.id}`).toBeGreaterThan(1.7)
  for (const a of L) for (const b of L) if (a.id < b.id && Math.abs(a.p[2] - b.p[2]) < 0.5) expect(Math.abs(a.p[0] - b.p[0]), `${a.id} dan ${b.id}`).toBeGreaterThan((a.w + b.w) / 2)
})
test('kotak pendingin dipasang di semua jendela dinding Utsmani, kecuali di petak Mihrab Utsmani yang jendelanya tertutup mawar', () => {
  const u = MIHRABS.find((h) => h.id === 'utsmani')!, di = (n: 'nd_kiblat' | 'nd_pendingin') => mods[n].filter((m) => Math.abs(m.p[0] - u.p[0]) < 2.6 && Math.abs(m.p[2] - mods.nd_mihrab_utsmani[0].p[2]) < 1)
  expect(di('nd_kiblat').length).toBe(1); expect(di('nd_pendingin').length).toBe(0); expect(mods.nd_pendingin.length).toBe(mods.nd_kiblat.length - 1)
})

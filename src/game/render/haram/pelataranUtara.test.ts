import { expect, test } from 'bun:test'
import { inPoly, type Pt } from '../../config/haram'
import { UNDAK, padatUtara, pelataranUtara } from '../../config/kompleksUtara'
import { BUKA, LANTAI_SAMBUNG, TOILET_UTARA, batasTepi, depanToilet, diLuarDunia, diPelataranUtara, lampuUtara, padatPelataran, tembokDunia } from '../../config/pelataranUtara'
import { kutub } from '../../config/perluasanDasar'
import { TIMES } from '../../config/timeOfDay'
import { crowdFor } from '../../config/timeOfDay'
import { WORLD } from '../../config/world'
import { crowdPose, type CrowdPose } from '../../data/haramCrowd'
import { FACILITIES } from '../../data/haramFacilities'
import { HARAM_NAV } from '../../data/haramNav'
import { blockedAt } from '../../data/haramObstacles'
import { UT_SEEN, buildPelataran, utCount } from '../../data/pelataranJamaah'
import { findPath } from '../../logic/navgraph'
import { QUALITY } from '../../state/store'
import { bendaPelataran } from './pelataranUtaraGeo'

const jarak = (p: { x: number; z: number; ry: number; hw: number; hd: number }, x: number, z: number) => { const dx = x - p.x, dz = z - p.z; return Math.max(Math.abs(dx * Math.cos(p.ry) - dz * Math.sin(p.ry)) - p.hw, Math.abs(dx * Math.sin(p.ry) + dz * Math.cos(p.ry)) - p.hd) }

test('sebelas bangunan toilet dari peta: pria tujuh, wanita empat; tidak bertumpuk dengan bangunan lain atau tiang lampu', () => {
  expect(TOILET_UTARA).toHaveLength(11); expect(TOILET_UTARA.filter((q) => q.wanita)).toHaveLength(4)
  const T = padatPelataran(), U = padatUtara()
  for (const [i, a] of T.entries()) for (const b of [...T.slice(i + 1), ...U]) {
    const s = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].map(([p, q]): Pt => [a.x + Math.cos(a.ry) * a.hw * p + Math.sin(a.ry) * a.hd * q, a.z - Math.sin(a.ry) * a.hw * p + Math.cos(a.ry) * a.hd * q])
    for (const [x, z] of s) expect(jarak(b, x, z), `${i}`).toBeGreaterThan(0.8)
  }
  for (const q of TOILET_UTARA) expect(blockedAt(depanToilet(q, 1.5)[0], 0, depanToilet(q, 1.5)[1])).toBeNull()
  for (const p of lampuUtara()) expect(inPoly(...p, pelataranUtara())).toBe(true)
})
test('batas dunia: seluruh pelataran sampai kaki teras bisa didatangi, dan tidak ada celah keluar', () => {
  // penuhi dari depan gerbang dengan langkah 1 m; dinding dunia, batas tepi dan benda padat menghalangi
  const T = tembokDunia(), E = batasTepi(), P = padatUtara(), seg = (x: number, z: number, [a, b]: [Pt, Pt]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) }
  const halang = (x: number, z: number) => T.some((t) => Math.abs(x - t.x) < t.hx + 0.3 && Math.abs(z - t.z) < t.hz + 0.3) || E.some((r) => seg(x, z, r) < 0.8) || P.some((p) => jarak(p, x, z) < 0.3)
  const awal = kutub(400).map(Math.round) as Pt, lihat = new Set([awal.join()]), antre: Pt[] = [awal]; let luar = 0
  while (antre.length) {
    const [x, z] = antre.pop()!
    if (x < WORLD.minX || z < WORLD.minZ) { luar++; expect(inPoly(x, z, pelataranUtara()) || diPelataranUtara(x, z), `${x},${z} di luar pelataran`).toBe(true); expect(LANTAI_SAMBUNG.some(([a, b, c, d]) => x > a && x < b + 1 && z > c && z < d + 1), `${x},${z} tanpa lantai`).toBe(true) }
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q: Pt = [x + i, z + j], k = q.join(); if (lihat.has(k) || z + j > -100 || halang(...q)) continue; lihat.add(k); antre.push(q) }
  }
  expect(luar).toBeGreaterThan(8000)
  for (const a of [-30, -20, -8, 8, 20, 30]) { const [x, z] = kutub(UNDAK.r0 - 6, a).map(Math.round); expect(lihat.has(`${x},${z}`), `kaki teras ${a}`).toBe(true) }
  expect(BUKA.utara[0]).toBeLessThan(BUKA.utara[1]); expect(BUKA.barat[0]).toBeLessThan(BUKA.barat[1])
})
test('lantai sambungan persis bagian pelataran yang di luar kotak dunia', () => {
  const luar = diLuarDunia(pelataranUtara()); expect(luar).toHaveLength(2)
  for (const p of luar) for (const [x, z] of p) expect(x <= WORLD.minX + 1e-6 || z <= WORLD.minZ + 1e-6).toBe(true)
  for (const a of [-30, -10, 10, 30]) for (const r of [400, 450, 495]) { const [x, z] = kutub(r, a), di = x < WORLD.minX || z < WORLD.minZ; expect(luar.filter((p) => inPoly(x, z, p)).length, `${r}@${a}`).toBe(di ? 1 : 0) }
})
test('jamaah pelataran: jumlahnya tepat di semua kualitas dan waktu, dan tidak ada yang menembus benda', () => {
  const P = {} as CrowdPose
  for (const q of Object.values(QUALITY)) for (const t of TIMES) { const n = utCount(crowdFor(q.crowd, t, false)); expect(buildPelataran(n)).toHaveLength(n) }
  for (const n of buildPelataran(utCount(260))) for (let t = 0; t < (n.path ? 500 : 1); t += 0.9) { crowdPose(n, t, P); expect({ x: P.x, z: P.z, halang: blockedAt(P.x, 0, P.z) }).toEqual({ x: P.x, z: P.z, halang: null }) }
  expect(utCount(0)).toBe(0); expect(UT_SEEN).toBeGreaterThan(100)
})
test('navigasi: dari Gerbang Raja Abdullah ke depan teras dan ke kedua toilet terdekat, jalannya bebas benda', () => {
  const at = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
  for (const to of ['ut_teras', 'f_toilet_utara_p', 'f_toilet_utara_w', 'ut_b5', 'ut_t5']) expect(findPath(HARAM_NAV, 'g_abdullah', to), to).toBeTruthy()
  for (const e of HARAM_NAV.edges) { if (!/^(ut_|f_toilet_utara|ka_luar)/.test(e.a) || !/^(ut_|f_toilet_utara|ka_luar)/.test(e.b)) continue; const a = at.get(e.a)!.pos, b = at.get(e.b)!.pos; for (let t = 0; t <= 1; t += 0.02) expect(blockedAt(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t), `${e.a}-${e.b}`).toBeNull() }
  expect(FACILITIES.filter((f) => f.id.startsWith('toilet_utara')).map((f) => f.name)).toEqual(['Toilet pria (pelataran utara)', 'Toilet wanita (pelataran utara)'])
})
test('benda pelataran ringan dan berdiri di tanah', () => { const g = bendaPelataran(); g.computeBoundingBox(); expect(g.boundingBox!.min.y).toBeCloseTo(0); expect(g.attributes.position.count / 3).toBeLessThan(5000) })

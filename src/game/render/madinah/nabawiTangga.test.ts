import { expect, test } from 'bun:test'
import { BIG_GATES, FENCE_GATES, GATE, MINARETS, MQ, MUWAJAHAH_Z, QUBA_PRAY, RAWDAH, fenceRuns, qubaFloor, type Rect } from '../../config/madinah'
import * as N from './nabawiModules'
import { ANAK_TANGGA, BORDES, LANDAI, LANTAI_NB, MAMPAT, balokTangga, lantaiKota, lantaiNabawi } from './nabawiTangga'

test('lantai masjid tiga anak tangga di atas pelataran: rata di dalam, di bordes dan di dua halaman dalam; pelataran dan kota tetap 0', () => {
  expect(LANTAI_NB).toBeCloseTo(0.45, 9)
  for (const [x, z] of [[(RAWDAH.x0 + RAWDAH.x1) / 2, (RAWDAH.z0 + RAWDAH.z1) / 2], [-120, -200], [3.2, -150], [3.2, -95], [-40, MUWAJAHAH_Z]]) expect(lantaiNabawi(x, z)).toBe(LANTAI_NB)
  for (const [x, z] of [[0, 20], [-3.4, 116], [-90, 20], [320, 6], [-21, 222], ...FENCE_GATES.map((g) => [g.x, g.z])]) expect(lantaiKota(x, z)).toBe(0)
  expect(lantaiKota(...QUBA_PRAY)).toBe(qubaFloor(...QUBA_PRAY))
})
test('tiap pintu luar punya tangga: dari pelataran naik satu anak tangga demi satu sampai lantai masjid, tanpa turun lagi', () => {
  const pintu = [...N.bigDoors().map((d) => d.p), ...N.gateSpots().filter((g) => !(g.z < MQ.zWing - 1 && g.x > MQ.oldX0 - 1 && g.x < MQ.oldX1 + 1 && g.z > MQ.zNorth + 1)).map((g): [number, number] => [g.x, g.z])]
  expect(pintu.length).toBe(41 + 12); expect(BORDES.length).toBe(9 + 12)
  for (const [x, z] of pintu) {
    const b = BORDES.find(({ r }) => x >= r.x0 - 0.01 && x <= r.x1 + 0.01 && z >= r.z0 - 0.01 && z <= r.z1 + 0.01)!
    expect(b, `${x},${z}`).toBeDefined()
    let h = 0, naik = 0
    for (let d = 16; d >= -4; d -= 0.02) {
      const k = lantaiNabawi(b.alongX ? x : x + b.out * (d + 0.001), b.alongX ? z + b.out * (d + 0.001) : z)
      expect(k).toBeGreaterThanOrEqual(h - 1e-9); if (k > h + 1e-9) { naik++; expect(k - h).toBeLessThanOrEqual(ANAK_TANGGA.tinggi + 1e-9) } h = k
    }
    expect(h).toBe(LANTAI_NB); expect(naik).toBe(ANAK_TANGGA.banyak)
  }
})
test('bordes menampung muka gerbang dan menara pintunya; tidak saling menimpa, tidak menimpa payung, pagar atau menara masjid', () => {
  const lebar = (r: Rect, m: number): Rect => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m }), kena = (r: Rect, x: number, z: number, m: number) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m
  for (const t of N.bigGateSolids().towers) expect(BORDES.some(({ r }) => t.x0 >= r.x0 - 0.8 && t.x1 <= r.x1 + 0.8 && t.z0 >= r.z0 - 0.8 && t.z1 <= r.z1 + 0.8)).toBe(true)
  const tapak = BORDES.flatMap((b) => [{ id: b.id, r: lebar(b.r, 2 * ANAK_TANGGA.pijak) }, ...(b.landai ? [{ id: b.id, r: { x0: Math.min(b.landai.dari[0], b.landai.ke[0]) - (b.alongX ? 0 : LANDAI.lebar / 2), x1: Math.max(b.landai.dari[0], b.landai.ke[0]) + (b.alongX ? 0 : LANDAI.lebar / 2), z0: Math.min(b.landai.dari[1], b.landai.ke[1]) - (b.alongX ? LANDAI.lebar / 2 : 0), z1: Math.max(b.landai.dari[1], b.landai.ke[1]) + (b.alongX ? LANDAI.lebar / 2 : 0) } }] : [])])
  const salah: string[] = []
  for (const a of tapak) {
    for (const b of tapak) if (a.id !== b.id && a.r.x0 < b.r.x1 && a.r.x1 > b.r.x0 && a.r.z0 < b.r.z1 && a.r.z1 > b.r.z0) salah.push(`${a.id} menimpa ${b.id}`)
    for (const u of N.plazaUmbrellas()) if (kena(a.r, u.p[0], u.p[2], 0.9)) salah.push(`${a.id} menimpa payung ${u.p[0]},${u.p[2]}`)
    for (const { a: p, b: q } of fenceRuns()) for (let t = 0; t <= 1; t += 0.02) if (kena(a.r, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.8)) { salah.push(`${a.id} menimpa pagar`); break }
    for (const [i, m] of MINARETS.entries()) if (kena(a.r, m[0], m[1], i < 2 ? 2.3 : 4)) salah.push(`${a.id} menimpa menara ${i}`)
    if (kena(a.r, (N.LOW_WALL.x0 + N.LOW_WALL.x1) / 2, (N.LOW_WALL.z0 + N.LOW_WALL.z1) / 2, 0)) salah.push(`${a.id} menimpa tembok rendah`)
  }
  expect(salah).toEqual([])
})
test('jalur landai 1 banding 12 di tiap gerbang besar, menurun mulus dari bordes ke pelataran', () => {
  const l = BORDES.filter((b) => b.landai); expect(l.length).toBe(BIG_GATES.length)
  expect(LANDAI.panjang / LANTAI_NB).toBeCloseTo(12, 6)
  for (const { landai } of l) {
    const { dari, ke } = landai!; let h = LANTAI_NB
    for (let t = 0.02; t < 1; t += 0.02) { const k = lantaiNabawi(dari[0] + (ke[0] - dari[0]) * t, dari[1] + (ke[1] - dari[1]) * t); expect(k).toBeLessThanOrEqual(h + 1e-9); expect(h - k).toBeLessThan(0.16); h = k }
    expect(h).toBeLessThan(0.02)
  }
})
test('isi bangunan yang dinaikkan tetap di bawah atap dan plafonnya bertemu langit-langit semula', () => {
  expect(LANTAI_NB + MQ.ceil * MAMPAT).toBeCloseTo(MQ.ceil, 9)
  expect(LANTAI_NB + GATE.towerTop * MAMPAT).toBeLessThanOrEqual(GATE.towerTop)
  const b = balokTangga(); expect(b.length).toBe(BORDES.length * ANAK_TANGGA.banyak); expect(Math.max(...b.map((k) => k[4]))).toBeCloseTo(LANTAI_NB, 9)
})
test('ruang lega: 18 × 18 m tanpa tiang dan lengkung di dalamnya, berplafon, satu lampu besar di tengah, empat tiang di tiap sudut', () => {
  const cols = N.saudiColumns(), kelompok = N.simpulKelompok(), arches = N.saudiArches(), lampu = N.nabawiLamps(), plafon = N.saudiCeiling()
  expect(N.LEGA_NB.length).toBe(9); expect(kelompok.length).toBe(9 * 4 + 8)
  for (const [i, j] of N.LEGA_NB) {
    const r = { x0: N.gx(i - 1), x1: N.gx(i + 2), z0: N.gz(j - 1), z1: N.gz(j + 2) }, dalam = (x: number, z: number) => x > r.x0 + 0.1 && x < r.x1 - 0.1 && z > r.z0 + 0.1 && z < r.z1 - 0.1
    expect(cols.some(([x, z]) => dalam(x, z))).toBe(false); expect(arches.some((a) => dalam(a.p[0], a.p[2]))).toBe(false)
    expect(plafon.filter((p) => dalam(p.p[0], p.p[2])).length).toBe(9)
    const l = lampu.filter((m) => dalam(m.p[0], m.p[2])); expect(l.length).toBe(1); expect(l[0].s![0]).toBeGreaterThan(1)
    for (const x of [r.x0, r.x1]) for (const z of [r.z0, r.z1]) expect(kelompok.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.01)).toBe(true)
    // tepinya tetap bertiang tiap petak, jadi lengkung di sekelilingnya utuh
    for (const k of [0, 1]) for (const z of [r.z0, r.z1]) expect(cols.some((p) => Math.hypot(p[0] - N.gx(i + k), p[1] - z) < 0.01)).toBe(true)
  }
  // jumlah tiang perluasan, termasuk yang berkelompok, di antara dua angka sumber (2.028 dan 2.104)
  const perluasan = N.wingCells().length + 3 * 9 * 4
  expect(perluasan).toBeGreaterThanOrEqual(2028); expect(perluasan).toBeLessThanOrEqual(2104)
  // tiang sekelompok tidak bertumpuk dan muat di jari-jari tabrakannya
  expect(N.KELOMPOK.geser * 2).toBeGreaterThan(0.7 * N.KELOMPOK.tebal * 2 - 0.1); expect(Math.hypot(N.KELOMPOK.geser, N.KELOMPOK.geser) + 0.45 * N.KELOMPOK.tebal).toBeLessThanOrEqual(N.KELOMPOK.r + 0.01)
})

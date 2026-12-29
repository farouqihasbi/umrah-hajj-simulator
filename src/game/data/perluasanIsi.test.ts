import { expect, test } from 'bun:test'
import { diLuarUtara, inKa, inVoid, kaColumns, lewatRuangKosong } from '../config/perluasan'
import { KA_Y, kutub, terhadap } from '../config/perluasanDasar'
import { KA_SECTORS, KA_SECTORS_ATAS } from '../config/perluasanSalat'
import { SAF_GAP, inSector } from '../config/haramPrayer'
import { TIMES, crowdFor, timeInfo } from '../config/timeOfDay'
import { barrierPush, setWorshippers, prayRig } from '../logic/prayBarrier'
import { QUALITY } from '../state/store'
import { crowdPose, worshippersOf, type CrowdPose } from './haramCrowd'
import { KARPET, rectGap } from './haramKarpet'
import { HARAM_NAV } from './haramNav'
import { blockedAt } from './haramObstacles'
import { bodyOnCarpet } from './haramPrayer'
import { lewatGerbang } from './perluasan'
import { FACILITIES } from './haramFacilities'
import { KA_ISI_SOLIDS, KA_ISI_SOLIDS_ATAS, kaWalks, kaCarpets, kaCarts, kaRacks, kaScreens, kaSigns, kaSlots } from './perluasanIsi'
import { KA_SEEN, buildKa, buildKaAtas, kaCount, kaCountAtas, kaSeen } from './perluasanJamaah'

const COLS = kaColumns().map((c) => c.p)
/** jarak titik ke kotak berputar */
const gap = (b: (typeof KA_ISI_SOLIDS)[number], x: number, z: number) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.ry), s = Math.sin(b.ry); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hw), Math.max(0, Math.abs(dx * s + dz * c) - b.hd)) }

test('isi ruang: jumlahnya', () => {
  const n = { karpet: kaCarpets().length, sekat: kaScreens().length, rak: kaRacks().length, wadah: kaCarts().length, papan: kaSigns().length, saf: kaSlots().length }
  console.log(JSON.stringify(n))
  expect(n.karpet).toBeGreaterThan(350); expect(n.sekat).toBeGreaterThan(30); expect(n.rak).toBeGreaterThan(20); expect(n.wadah).toBeGreaterThan(15); expect(n.papan).toBe(8); expect(n.saf).toBeGreaterThan(150)
})
test("karpet: di dalam gedung, tegak lurus arah Ka'bah, tidak tertindih alas pilar, dan tidak saling bertumpuk", () => {
  const list = kaCarpets()
  list.forEach((c, i) => {
    const [x, , z] = c.p, t = c.ry! - Math.PI / 2
    expect(inKa(x, z)).toBe(true); expect(Math.abs(Math.cos(t) * -z - Math.sin(t) * x)).toBeLessThan(0.01)
    expect(Math.min(...COLS.map((p) => rectGap(x, z, t, c.len, p)))).toBeGreaterThan(0.91)
    for (const d of list.slice(i + 1)) if (d.zone === c.zone && d.row === c.row) expect(Math.hypot(d.p[0] - x, d.p[2] - z)).toBeGreaterThan((c.len + d.len) / 2)
  })
  expect(SAF_GAP).toBeGreaterThan(KARPET.w)
})
test('tempat di saf: seluruh badan di atas karpet, tidak di jalur orang, tidak menempel pilar; pria di depan sekat, wanita di belakangnya', () => {
  const wall = kaScreens().map((s) => Math.hypot(s.p[0], s.p[2])), seen = new Set<string>()
  for (const q of kaSlots()) {
    const s = KA_SECTORS.find((k) => k.id === q.zone)!, r = Math.hypot(...q.pos)
    expect(bodyOnCarpet(s, q.row, q.j, kaCarpets())).toBe(true); expect(blockedAt(q.pos[0], 0, q.pos[1])).toBeNull()
    const near = wall.filter((w) => Math.abs(w - s.r0) < 25)
    expect(near.every((w) => (q.female ? r > w : r < w))).toBe(true)
    const key = `${q.zone}|${q.row}|${q.j}`; expect(seen.has(key)).toBe(false); seen.add(key)
  }
  expect(kaSlots().slice(0, 12).filter((q) => q.female).length).toBe(4)
})
test('sekat dan wadah Zamzam tidak menutup jalur navigasi, tidak menabrak pilar, dan tidak di atas karpet', () => {
  for (const [a, b] of kaWalks()) for (let t = 0; t <= 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; expect(Math.min(...KA_ISI_SOLIDS.map((k) => gap(k, x, z)))).toBeGreaterThan(1.2) }
  for (const k of KA_ISI_SOLIDS) expect(Math.min(...COLS.map((p) => gap(k, ...p)))).toBeGreaterThan(0.95)
  for (const c of kaCarts()) expect(KA_SECTORS.some((s) => inSector(s, c.p[0], c.p[2], 0.6))).toBe(false)
})
test('rak mushaf menempel di muka pilar yang membelakangi Ka\'bah', () => {
  for (const { p, ry = 0 } of kaRacks()) { const c = COLS.reduce((b, q) => (Math.hypot(q[0] - p[0], q[1] - p[2]) < Math.hypot(b[0] - p[0], b[1] - p[2]) ? q : b)); expect(Math.hypot(c[0] - p[0], c[1] - p[2])).toBeCloseTo(0.3); expect(Math.sin(ry) * p[0] + Math.cos(ry) * p[2]).toBeGreaterThan(0) }
})
test('papan terbaca dari lorong tengah dan tidak menabrak pilar', () => {
  for (const s of kaSigns()) { const q = terhadap(0, s.p[0], s.p[2]), v = terhadap(0, s.p[0] + Math.sin(s.ry), s.p[2] + Math.cos(s.ry)); expect(Math.abs(v.s)).toBeLessThan(Math.abs(q.s)); expect(Math.min(...COLS.map((p) => Math.hypot(p[0] - s.p[0], p[1] - s.p[2])))).toBeGreaterThan(1.8) }
})
test('jamaah: jumlahnya tepat di semua kualitas dan waktu, dan tidak ada yang menembus benda', () => {
  const P = {} as CrowdPose
  for (const q of Object.values(QUALITY)) for (const t of TIMES) {
    const n = kaCount(crowdFor(q.crowd, t, false)), list = buildKa(n, timeInfo(t).pray)
    expect(list).toHaveLength(n); expect(list.filter((c) => c.pray).length).toBeGreaterThan(n * 0.35)
  }
  for (const n of buildKa(kaCount(260), 0.1)) for (let t = 0; t < (n.path ? 500 : 1); t += 0.7) { crowdPose(n, t, P); expect({ role: n.role, x: P.x, z: P.z, halang: n.role === 'berdoa' ? null : blockedAt(P.x, 0, P.z) }).toEqual({ role: n.role, x: P.x, z: P.z, halang: null }) }
  expect(FACILITIES.filter((f) => f.utara && f.kind !== 'toilet')).toHaveLength(7)
})
test('penghalang lembut memuat jamaah dari kedua kerumunan', () => {
  setWorshippers('a', [{ x: 0, z: 0, ry: 0 }]); setWorshippers('b', [{ x: 9, z: 0, ry: 0 }]); expect(prayRig.list).toHaveLength(2)
  setWorshippers('a', []); expect(prayRig.list.map((w) => w.x)).toEqual([9]); setWorshippers('b', []); expect(prayRig.list).toHaveLength(0)
})
test('orang yang tidak mungkin terlihat tidak digambar; yang di garis pandang lewat gerbang tetap digambar', () => {
  const depan = kutub(410), saf = kutub(275, 9)
  expect(kaSeen(depan[0], 2, depan[1], kutub(300), false)).toBe(true); expect(kaSeen(depan[0], 2, depan[1], saf, true)).toBe(false); expect(kaSeen(depan[0], 60, depan[1], saf, true)).toBe(true)
  expect(kaSeen(...([kutub(262)[0], 2, kutub(262)[1]] as [number, number, number]), saf, true)).toBe(true); expect(KA_SEEN).toBeGreaterThan(60)
  expect(kaSeen(kutub(375)[0], 2, kutub(375)[1], kutub(255), false)).toBe(true); expect(kaSeen(kutub(375)[0], 2, kutub(375)[1], saf, true)).toBe(false)
})
test('dari pelataran utara: isi gedung di balik dinding tertutup, yang lewat gerbang atau pintu terlihat', () => {
  const at = (r: number, a: number, y = 2) => { const [x, z] = kutub(r, a); return diLuarUtara(x, y, z) }
  expect(at(400, 0)).toBe(true); expect(at(375, 25)).toBe(true); expect(at(300, 0)).toBe(false); expect(at(400, 0, 40)).toBe(false); expect(at(190, 0)).toBe(false); expect(at(400, 180)).toBe(false)
  for (const r of [395, 410, 430]) {
    const c = kutub(r)
    for (const q of [220, 300, 370]) expect(lewatGerbang(...c, kutub(q), 6)).toBe(true)
    expect(lewatGerbang(...c, kutub(370, 14), 6)).toBe(false); expect(lewatGerbang(...c, kutub(340, -24), 6)).toBe(false)
  }
  // persis di ambang gerbang semuanya terlihat
  expect(lewatGerbang(...kutub(385.5), kutub(340, -24), 6)).toBe(true)
  // dari depan pintu samping, ruang di belakang pintunya terlihat
  expect(lewatGerbang(...kutub(385, 24.9), kutub(330, 24.9), 6)).toBe(true)
})

// ---------- lantai atas ----------
const Y = KA_Y.upper
test('lantai atas: jumlahnya, dan semua benda berdiri di lantai atas', () => {
  const n = { karpet: kaCarpets(1).length, sekat: kaScreens(1).length, rak: kaRacks(1).length, wadah: kaCarts(1).length, papan: kaSigns(1).length, saf: kaSlots(1).length }
  console.log(JSON.stringify(n))
  expect(n.karpet).toBeGreaterThan(200); expect(n.sekat).toBeGreaterThan(16); expect(n.rak).toBeGreaterThan(10); expect(n.wadah).toBeGreaterThan(8); expect(n.papan).toBe(8); expect(n.saf).toBeGreaterThan(200)
  for (const q of [...kaCarpets(1), ...kaScreens(1), ...kaRacks(1), ...kaCarts(1)]) expect(q.p[1]).toBe(Y)
  for (const q of kaCarpets()) expect(q.p[1]).toBe(0)
})
test("lantai atas: karpet menghadap Ka'bah, tidak tertindih pilar, dan tidak satu sudut pun di atas ruang kosong, lubang eskalator atau pagar", () => {
  for (const c of kaCarpets(1)) {
    const [x, , z] = c.p, t = c.ry! - Math.PI / 2
    expect(Math.abs(Math.cos(t) * -z - Math.sin(t) * x)).toBeLessThan(0.01); expect(Math.min(...COLS.map((p) => rectGap(x, z, t, c.len, p)))).toBeGreaterThan(0.91)
    for (const u of [-0.5, 0, 0.5]) for (const v of [-0.6, 0.6]) {
      const q = blockedAt(x + Math.cos(c.ry!) * u * c.len + Math.sin(c.ry!) * v, Y, z - Math.sin(c.ry!) * u * c.len + Math.cos(c.ry!) * v)
      // 'tiang' memuat ruang badan orang; jarak karpet ke alas pilar sudah diperiksa di atas
      expect(q === 'tiang' ? null : q).toBeNull()
    }
  }
})
test('lantai atas: seluruh badan di atas karpet, tidak terhalang, pria di depan sekat dan wanita di belakangnya', () => {
  const wall = kaScreens(1).map((s) => Math.hypot(s.p[0], s.p[2])), seen = new Set<string>()
  for (const q of kaSlots(1)) {
    const s = KA_SECTORS_ATAS.find((k) => k.id === q.zone)!, r = Math.hypot(...q.pos)
    expect(bodyOnCarpet(s, q.row, q.j, kaCarpets(1))).toBe(true); expect(blockedAt(q.pos[0], Y, q.pos[1])).toBeNull()
    expect(wall.filter((w) => w > s.r0 && w < s.r0 + 20).every((w) => (q.female ? r > w : r < w))).toBe(true)
    const key = `${q.zone}|${q.row}|${q.j}`; expect(seen.has(key)).toBe(false); seen.add(key)
  }
})
test('lantai atas: sekat dan wadah tidak menutup jalur, tidak menabrak pilar, tidak menggantung di ruang kosong; papan bebas pilar', () => {
  for (const [a, b] of kaWalks(1)) for (let t = 0; t <= 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; expect(Math.min(...KA_ISI_SOLIDS_ATAS.map((k) => gap(k, x, z)))).toBeGreaterThan(1.2) }
  for (const k of KA_ISI_SOLIDS_ATAS) { expect(Math.min(...COLS.map((p) => gap(k, ...p)))).toBeGreaterThan(0.95); for (const u of [-1, 0, 1]) expect(inVoid(k.x + Math.cos(k.ry) * k.hw * u, k.z - Math.sin(k.ry) * k.hw * u, 0.3)).toBe(false) }
  for (const c of kaCarts(1)) expect(KA_SECTORS_ATAS.some((s) => inSector(s, c.p[0], c.p[2], 0.6))).toBe(false)
  for (const s of kaSigns(1)) expect(Math.min(...COLS.map((p) => Math.hypot(p[0] - s.p[0], p[1] - s.p[2])))).toBeGreaterThan(1.8)
})
test('jamaah lantai atas: jumlahnya tepat, semuanya di lantai atas, dan tidak ada yang menembus benda', () => {
  const P = {} as CrowdPose
  for (const q of Object.values(QUALITY)) for (const t of TIMES) { const n = kaCountAtas(crowdFor(q.crowd, t, false)); expect(buildKaAtas(n, timeInfo(t).pray)).toHaveLength(n) }
  for (const n of buildKaAtas(kaCountAtas(260), 0.1)) for (let t = 0; t < (n.path ? 400 : 1); t += 0.7) { crowdPose(n, t, P); expect(P.y).toBe(Y); expect({ role: n.role, x: P.x, z: P.z, halang: n.role === 'berdoa' ? null : blockedAt(P.x, Y, P.z) }).toEqual({ role: n.role, x: P.x, z: P.z, halang: null }) }
})
test('penghalang lembut hanya berlaku di lantai yang sama', () => {
  const w = worshippersOf(buildKaAtas(60, 0.1))
  expect(w.length).toBeGreaterThan(20); expect(w.every((q) => q.lantai === 1)).toBe(true)
  expect(barrierPush(w[0].x, w[0].z, w, 1)).not.toBeNull(); expect(barrierPush(w[0].x, w[0].z, w)).toBeNull()
})
test('antarlantai: hanya yang segaris dengan ruang kosong yang digambar', () => {
  const balkon = kutub(307.8, 0, 22), bawah = kutub(307.8), saf = kutub(262, 14.9), saf0 = kutub(262, 14.9)
  // dari balkon: orang di lorong bawah kubah terlihat, orang di balik pelat tidak
  expect(kaSeen(balkon[0], Y + 2, balkon[1], bawah, false)).toBe(true); expect(kaSeen(balkon[0], Y + 2, balkon[1], kutub(262, 11), true)).toBe(false)
  // dari lantai dasar tepat di bawah saf lantai atas: tertutup pelat; dari lantai atas sendiri: terlihat
  expect(kaSeen(saf0[0], 2, saf0[1], saf, true, true)).toBe(false); expect(kaSeen(saf[0] + 8, Y + 2, saf[1], saf, true, true)).toBe(true)
  // dari pelataran utara dan dari atas atap lantai atas tertutup
  expect(kaSeen(...([kutub(410)[0], 2, kutub(410)[1]] as [number, number, number]), saf, true, true)).toBe(false); expect(kaSeen(saf[0], 60, saf[1], saf, true, true)).toBe(false)
  expect(lewatRuangKosong(0, 2, 0, 5, 1, 5)).toBe(true)
})
test('semua ruas jalan kaki di lantai atas gedung ini bebas dari tiang, pagar, lubang, poros lift dan benda', () => {
  const at = (id: string) => HARAM_NAV.nodes.find((n) => n.id === id)!, bad: string[] = []
  for (const e of HARAM_NAV.edges.filter((q) => q.kind === 'walk')) {
    const a = at(e.a), b = at(e.b)
    if (a.floor !== 1 || b.floor !== 1 || !inKa(...(a.pos as [number, number])) || !inKa(...(b.pos as [number, number]))) continue
    for (let t = 0; t <= 1; t += 0.01) { const q = blockedAt(a.pos[0] + (b.pos[0] - a.pos[0]) * t, Y, a.pos[1] + (b.pos[1] - a.pos[1]) * t); if (q) { bad.push(`${e.a}-${e.b} (${q})`); break } }
  }
  expect(bad).toEqual([])
})

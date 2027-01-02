import { expect, test } from 'bun:test'
import { BIG_GATES, FENCE_GATES, MQ, SERVICES, fenceRuns, type Pt } from '../config/madinah'
import { inPlaza, inService, mosqueDist, nabawiSitters, plazaUmbrellas } from '../render/madinah/nabawiModules'
import { lantaiNabawi } from '../render/madinah/nabawiTangga'
import { crowdPose } from './haramCrowd'
import { BEBAS_MISI, IMAM_Z, TAMPIL, UMPAK, ambang, dekatMisi, dekatPelataran, jatah, pelataranNabawi, tampilan, type Warga } from './pelataranNabawi'

const P = pelataranNabawi(), diam = P.filter((w) => w.npc.stand), jalan = P.filter((w) => w.npc.path), U = plazaUmbrellas().map((u): Pt => [u.p[0], u.p[2]])
const petak = new Map<string, Warga[]>(); for (const w of diam) { const [x, z] = w.npc.stand!.pos, k = `${Math.floor(x / 4)},${Math.floor(z / 4)}`; petak.set(k, [...(petak.get(k) ?? []), w]) }
const sekitar = (x: number, z: number) => { const a = Math.floor(x / 4), b = Math.floor(z / 4), o: Warga[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) o.push(...(petak.get(`${a + i},${b + j}`) ?? [])); return o }
/** umpak payung terdekat, dari kisi 26 m */
const kisi = new Map(U.map((u) => [`${Math.round((u[0] - 18.8) / 26)},${Math.round((u[1] - 1) / 26)}`, u])), umpak = (x: number, z: number) => kisi.get(`${Math.round((x - 18.8) / 26)},${Math.round((z - 1) / 26)}`)

test('pelataran berpenghuni: duduk, bersaf, berdiri, berjalan, dan petugas; susunannya selalu sama', () => {
  expect(P.length).toBeGreaterThan(3000); expect(pelataranNabawi()).toBe(P)
  expect(P.filter((w) => w.duduk).length).toBeGreaterThan(1500); expect(P.filter((w) => w.alas).length).toBeGreaterThan(400); expect(jalan.length).toBeGreaterThan(1200)
  expect(P.filter((w) => w.npc.role === 'keamanan').length).toBeGreaterThan(BIG_GATES.length * 2 - 3)
  const f = P.filter((w) => w.kelas === 'wanita').length / P.length; expect(f).toBeGreaterThan(0.3); expect(f).toBeLessThan(0.55)
})
test('yang duduk dan berdiri: di dalam pagar, di luar umpak payung, tangga, layanan dan jalur misi; tidak ada yang bertumpuk', () => {
  for (const w of diam) {
    const [x, z] = w.npc.stand!.pos, petugas = w.kelas === 'petugas', u = umpak(x, z)
    const salah = !inPlaza(x, z, 2) ? 'pagar' : inService(x, z, 1) ? 'layanan' : u && Math.max(Math.abs(u[0] - x), Math.abs(u[1] - z)) < UMPAK + 0.4 ? 'umpak' : lantaiNabawi(x, z) > 0 ? 'tangga' : mosqueDist(x, z) < 4 ? 'dinding' : !petugas && dekatMisi(x, z, BEBAS_MISI) ? 'misi' : FENCE_GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.half) ? 'gerbang' : sekitar(x, z).some((o) => o !== w && Math.hypot(o.npc.stand!.pos[0] - x, o.npc.stand!.pos[1] - z) < 0.7) ? 'bertumpuk' : ''
    expect({ x, z, salah }).toEqual({ x, z, salah: '' })
  }
})
test('yang bersaf di atas sajadah menghadap kiblat (selatan); hanya mereka yang memperagakan salat', () => {
  for (const w of P) { if (w.alas) { expect(w.npc.stand!.ry).toBe(0); expect(w.duduk).toBe(true) } if (w.salat) expect(w.alas).toBe(true) }
})
test('jamaah selalu di belakang imam: tidak ada saf, sajadah atau yang salat di selatan Mihrab Utsmani, baik di pelataran maupun di dalam masjid', () => {
  expect(IMAM_Z).toBeGreaterThan(MQ.zWing); expect(IMAM_Z).toBeLessThan(MQ.zQibla)
  for (const w of P) if (w.alas || w.salat) expect(w.npc.stand!.pos[1]).toBeLessThan(IMAM_Z - 1)
  for (const [, z] of [...nabawiSitters(216), ...nabawiSitters(144, true)]) expect(z).toBeLessThan(IMAM_Z - 1)
  // pelataran selatan tetap berpenghuni, tetapi bukan saf
  expect(diam.filter((w) => w.npc.stand!.pos[1] > 0).length).toBeGreaterThan(300)
})
test('yang berjalan tidak menembus umpak payung, bangunan layanan, pagar, dinding masjid, atau orang yang duduk', () => {
  const Q = { x: 0, z: 0, ry: 0, moving: false, y: 0 }, pagar = fenceRuns(), salah = new Map<string, number>(), di = (k: string) => salah.set(k, (salah.get(k) ?? 0) + 1)
  const ruas = (x: number, z: number, a: Pt, b: Pt) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
  for (const w of jalan) {
    const p = w.npc.path!, n = Math.ceil(p.len)
    for (let i = 0; i < n; i++) {
      crowdPose(w.npc, (i * 2) / p.v, Q); const { x, z } = Q, u = umpak(x, z)
      if (u && Math.max(Math.abs(u[0] - x), Math.abs(u[1] - z)) < UMPAK + 0.3) di(`umpak ${u}`)
      if (SERVICES.some((v) => Math.abs(x - v.x) < v.w / 2 && Math.abs(z - v.z) < v.d / 2)) di('layanan')
      if ((x < -325 || x > 190 || z > 121 || z < -386) && pagar.some((r) => ruas(x, z, r.a, r.b) < 0.9)) di(`pagar ${Math.round(x)},${Math.round(z)}`)
      if (sekitar(x, z).some((o) => Math.hypot(o.npc.stand!.pos[0] - x, o.npc.stand!.pos[1] - z) < 0.55)) di('orang')
      // di dalam masjid hanya sampai 4 m di balik garis pintunya
      if (x > MQ.x0 + 4.8 && x < MQ.x1 - 4.8 && z > MQ.zNorth + 4.8 && z < MQ.zWing - 4.8) di('dalam masjid')
    }
  }
  expect([...salah]).toEqual([])
})
test('yang menuju pintu wanita semuanya wanita, yang menuju pintu masjid lainnya semuanya pria', () => {
  let w0 = 0
  for (const w of jalan) for (const [x, z] of [w.npc.path!.pts[0], w.npc.path!.pts.at(-1)!]) {
    if (!(x > MQ.x0 && x < MQ.x1 && z > MQ.zNorth && z < MQ.zWing)) continue
    const wanita = (x < MQ.x0 + 6 || x > MQ.x1 - 6) && Math.abs(z + 254.3) < 15 || z < MQ.zNorth + 6 && (Math.abs(x - 131.8) < 15 || Math.abs(x - 65.8) < 3)
    expect(w.kelas).toBe(wanita ? 'wanita' : 'pria'); if (wanita) w0++
  }
  expect(w0).toBeGreaterThan(40)
})
test('di dekat pemain semuanya tampil, makin jauh makin jarang; jumlah yang digambar cukup untuk pelataran yang paling padat', () => {
  expect(ambang(10, 45, 150)).toBe(1); expect(ambang(90, 45, 150)).toBeLessThan(0.36); expect(ambang(151, 45, 150)).toBe(-1); expect(ambang(10, 45, 150, 0.45)).toBe(0.45)
  const Q = { x: 0, z: 0, ry: 0, moving: false, y: 0 }, pos = P.map((w) => { crowdPose(w.npc, 100, Q); return [Q.x, Q.z] as Pt })
  for (const T of Object.values(TAMPIL)) {
    const j = jatah(T.n); expect(j.pria + j.wanita + j.petugas).toBe(T.n); expect(tampilan(T.n).map((g) => g.kelas).filter((k) => k === 'wanita')).toHaveLength(j.wanita)
    for (const [x, z] of [[-4, 104], [-250, -40], [6, -350], [-90, 20], [240, -200], [100, 60]] as Pt[]) {
      // orang di lingkar penuh (r0) pasti muat; sisanya boleh bergantian
      const dalam = P.filter((w, i) => Math.hypot(pos[i][0] - x, pos[i][1] - z) < T.r0); for (const k of ['pria', 'wanita'] as const) expect({ x, z, k, muat: dalam.filter((w) => w.kelas === k).length <= j[k] }).toEqual({ x, z, k, muat: true })
      // pada waktu paling ramai yang seharusnya tampil tidak jauh melebihi yang sanggup digambar
      expect(P.filter((w, i) => w.u < ambang(Math.hypot(pos[i][0] - x, pos[i][1] - z), T.r0, T.jauh)).length).toBeLessThan(T.n * 1.05)
      expect(P.filter((w, i) => w.u < ambang(Math.hypot(pos[i][0] - x, pos[i][1] - z), T.r0, T.jauh)).length).toBeGreaterThan(40)
    }
  }
  expect(dekatPelataran(0, 100)).toBe(true); expect(dekatPelataran(0, 1000)).toBe(false)
})

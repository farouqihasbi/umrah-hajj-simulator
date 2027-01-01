import { arcadeColumns } from '../config/dindingMataf'
import { describe, expect, test } from 'bun:test'
import { MAIN_OUTER, MATAF_POLY, porticoColumns, hallColumns, inPoly } from '../config/haram'
import { crowdFor, TIMES, timeInfo } from '../config/timeOfDay'
import { PRAY_SHARE } from './haramPrayer'
import { HIJR, KAABA, MATAF, kaabaToWorld } from '../config/world'
import { QUALITY } from '../state/store'
import { FACILITIES, FACILITY_SIZE, type Facility } from './haramFacilities'
import { GATE_ROUTES, GROUP_SIZE, GUARD_POSTS, HIJR_REACH, SIDESTEP_R, TAWAF_MAX_R, TAWAF_MIN_R, buildCrowd, crowdPose, crowdShare, inKaabaOrHijr, lodEvery, sidestep, type CrowdNpc, type CrowdPose, type CrowdRole } from './haramCrowd'

/** semua jumlah kerumunan yang bisa muncul di permainan: tiap kualitas grafis × tiap waktu */
const COUNTS = [...new Set(Object.values(QUALITY).flatMap((q) => TIMES.flatMap((t) => [crowdFor(q.haram, t, false), crowdFor(q.haram, t, true)])))].sort((a, b) => a - b)
/** semua susunan yang bisa muncul: jumlah × bagian jamaah di zona shalat menurut waktu (ditambah bagian bawaan dunia tanpa pilihan waktu) */
const SETUPS: [number, number][] = [...new Map([...Object.values(QUALITY).flatMap((q) => TIMES.flatMap((t) => [false, true].map((sepi) => [crowdFor(q.haram, t, sepi), timeInfo(t).pray] as [number, number]))), ...Object.values(QUALITY).map((q) => [q.haram, PRAY_SHARE] as [number, number])].map((s) => [s.join('|'), s])).values()]
const cols = [...arcadeColumns(), ...porticoColumns(), ...hallColumns()]
const P: CrowdPose = { x: 0, z: 0, ry: 0, moving: false, y: 0 }
/** contoh waktu yang menyapu seluruh jalur: orang tawaf paling lambat butuh ±12 menit per putaran, jalur terpanjang ±10 menit bolak-balik */
const TIMES_S = Array.from({ length: 1500 }, (_, k) => k * 0.61)
const gap = (f: Facility, x: number, z: number) => { const { w, d } = FACILITY_SIZE[f.kind], dx = x - f.pos[0], dz = z - f.pos[1], lx = dx * Math.cos(f.ry) - dz * Math.sin(f.ry), lz = dx * Math.sin(f.ry) + dz * Math.cos(f.ry); return Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(lz) - d / 2)) }

describe('bentuk Ka\'bah dan Hijir Ismail untuk uji', () => {
  test('titik di dalam Ka\'bah, di dalam Hijir Ismail, dan di dindingnya dikenali; titik di luar tidak', () => {
    expect(inKaabaOrHijr(0, 0)).toBe(true)
    const inside = kaabaToWorld(0, -(KAABA.sizeZ / 2 + 4)), wall = kaabaToWorld(0, -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness / 2)), beyond = kaabaToWorld(0, -(HIJR_REACH + 0.6))
    expect(inKaabaOrHijr(inside[0], inside[1])).toBe(true); expect(inKaabaOrHijr(wall[0], wall[1])).toBe(true); expect(inKaabaOrHijr(beyond[0], beyond[1])).toBe(false)
    // sisi lain Ka'bah (arah Hajar Aswad) pada jarak yang sama berada di luar
    const other = kaabaToWorld(0, KAABA.sizeZ / 2 + 4)
    expect(inKaabaOrHijr(other[0], other[1])).toBe(false)
    expect(TAWAF_MIN_R).toBeGreaterThan(HIJR_REACH + 1)
  })
})

describe('susunan kerumunan', () => {
  test('pembagian peran selalu berjumlah tepat sama dengan jumlah yang diminta, dan tidak ada yang negatif', () => {
    for (let n = 0; n <= 300; n++) for (const pray of [0, 0.04, PRAY_SHARE, 0.12, 0.5]) {
      const s = crowdShare(n, pray), vals = Object.values(s)
      expect(vals.reduce((a, b) => a + b, 0)).toBe(n)
      expect(Math.min(...vals)).toBeGreaterThanOrEqual(0)
      if (pray === PRAY_SHARE) expect(buildCrowd(n).length).toBe(n)
    }
  })
  test('pada tiap jumlah yang dipakai permainan: sebagian besar tetap bertawaf, ada petugas, pengunjung gerbang, dan jamaah berdiri', () => {
    for (const [n, pray] of SETUPS) {
      const s = crowdShare(n, pray), ring = s.tawaf + s.lansia + s.rombongan + s.pemimpin + s.mutawwif
      expect({ n, ring: ring / n > 0.5 }).toEqual({ n, ring: true })
      expect(s.keamanan).toBeGreaterThanOrEqual(2); expect(s.kebersihan).toBeGreaterThanOrEqual(1); expect(s.gerbang).toBeGreaterThanOrEqual(2); expect(s.berdoa).toBeGreaterThanOrEqual(1); expect(s.shalat).toBeGreaterThanOrEqual(3)
      expect(s.rombongan).toBe((s.pemimpin + s.mutawwif) * GROUP_SIZE)
    }
    expect(crowdShare(260).mutawwif).toBe(1); expect(crowdShare(48).pemimpin).toBe(1)
  })
  test('susunan tetap untuk jumlah yang sama (tanpa angka acak saat berjalan)', () => {
    expect(JSON.stringify(buildCrowd(140))).toBe(JSON.stringify(buildCrowd(140)))
    const a = crowdPose(buildCrowd(140)[3], 12.5, { ...P }), b = crowdPose(buildCrowd(140)[3], 12.5, { ...P })
    expect(a).toEqual(b)
  })
  test('tampilan: petugas dan pemimpin punya seragam sendiri, lanjut usia berambut abu-abu, tidak ada petugas wanita tanpa hijab', () => {
    const c = buildCrowd(260), by = (r: CrowdRole) => c.filter((n) => n.role === r)
    for (const n of by('keamanan')) expect(n.look!.cloth).toBe('#5b6b4a')
    for (const n of by('kebersihan')) expect(n.look!.cloth).toBe('#2f8f6b')
    expect(by('pemimpin')[0].look!.outfit).toBe('staff'); expect(by('mutawwif')[0].look!.outfit).toBe('gamis')
    for (const n of by('lansia')) expect(n.look!.age).toBe(2)
    for (const n of c) if (n.look?.female) expect(n.look.outfit).toBe('abaya')
  })
})

describe('jalur: UJI WAJIB Hijir Ismail (seluruh orang, seluruh jumlah, sepanjang waktu)', () => {
  test('tidak ada satu pun orang yang masuk Ka\'bah atau Hijir Ismail, termasuk dindingnya (jarak aman 1 m)', () => {
    let checked = 0
    for (const [n, pray] of SETUPS) for (const npc of buildCrowd(n, 7, pray)) for (const t of TIMES_S) {
      crowdPose(npc, t, P); checked++
      if (inKaabaOrHijr(P.x, P.z, 1)) throw new Error(`${npc.role} masuk Ka'bah/Hijir Ismail pada t=${t} (jumlah ${n}): ${P.x.toFixed(1)}, ${P.z.toFixed(1)}`)
    }
    expect(checked).toBeGreaterThan(1_000_000)
  })
  test('setiap orang yang mengelilingi Ka\'bah berada di luar jangkauan terjauh Hijir Ismail dan di dalam pelataran tawaf', () => {
    for (const n of COUNTS) for (const npc of buildCrowd(n)) if (npc.ring) {
      expect(npc.ring.r).toBeGreaterThanOrEqual(TAWAF_MIN_R); expect(npc.ring.r).toBeGreaterThan(HIJR_REACH + 1); expect(npc.ring.r).toBeLessThanOrEqual(TAWAF_MAX_R + 1)
      // lingkaran penuh berada di dalam pelataran Mataf
      for (let k = 0; k < 72; k++) { const a = (k * Math.PI) / 36; expect(inPoly(Math.cos(a) * npc.ring.r, -Math.sin(a) * npc.ring.r, MATAF_POLY)).toBe(true) }
    }
  })
  test('arah tawaf: berlawanan arah jarum jam dengan Ka\'bah di sebelah kiri, untuk semua orang', () => {
    for (const npc of buildCrowd(260)) if (npc.ring) {
      expect(npc.ring.w).toBeGreaterThan(0)
      crowdPose(npc, 30, P)
      // arah hadap (sin ry, cos ry); Ka'bah di kiri: arah ke pusat ada di sisi kiri arah jalan
      const fx = Math.sin(P.ry), fz = Math.cos(P.ry), cx = -P.x, cz = -P.z
      expect(fx * cz - fz * cx).toBeLessThan(0)
      expect(Math.abs(fx * cx + fz * cz)).toBeLessThan(1e-6)
    }
  })
  test('menyingkir dari pemain tidak pernah mendorong orang tawaf ke dalam jari-jari aman, di mana pun pemain berdiri', () => {
    const c = buildCrowd(260).filter((n) => n.ring)
    for (let k = 0; k < 4000; k++) {
      const npc = c[k % c.length]
      crowdPose(npc, k * 1.7, P)
      // pemain tepat di luar, tepat di dalam, dan tepat di posisi orang itu
      const out = 1 + ((k % 3) - 1) * 0.04, q: CrowdPose = { ...P }
      sidestep(q, P.x * out, P.z * out, true)
      expect(Math.hypot(q.x, q.z)).toBeGreaterThanOrEqual(TAWAF_MIN_R - 1e-9)
      expect(inKaabaOrHijr(q.x, q.z, 1)).toBe(false)
      // jarak menyingkir penuh hanya dijamin bila orang itu tidak tertahan di jari-jari aman (keselamatan tawaf didahulukan)
      if (k % 3 !== 1 && Math.hypot(q.x, q.z) > TAWAF_MIN_R + 1e-6) expect(Math.hypot(q.x - P.x * out, q.z - P.z * out)).toBeGreaterThanOrEqual(SIDESTEP_R - 1e-6)
    }
  })
})

describe('lajur tawaf', () => {
  test('orang yang tawaf tidak pernah saling menembus: jarak pusat badan selalu lebih dari 0,55 m, pada tiap jumlah dan sepanjang waktu', () => {
    for (const n of COUNTS) {
      const list = buildCrowd(n).filter((c) => c.ring).sort((a, b) => a.ring!.r - b.ring!.r), Q = { ...P }
      for (const t of [0, 41, 333, 1207, 5000]) {
        const at = list.map((c) => { crowdPose(c, t, Q); return [Q.x, Q.z, c.ring!.r] })
        for (let i = 0; i < at.length; i++) for (let k = i + 1; k < at.length && at[k][2] - at[i][2] < 0.6; k++) expect(Math.hypot(at[i][0] - at[k][0], at[i][1] - at[k][1])).toBeGreaterThan(0.55)
      }
    }
  })
  test('lebih rapat di dekat Ka\'bah daripada di lingkar luar', () => {
    const ring = buildCrowd(700).filter((c) => c.ring).map((c) => c.ring!.r), per = (a: number, b: number) => ring.filter((r) => r >= a && r < b).length / (Math.PI * (b * b - a * a))
    expect(per(17, 28)).toBeGreaterThan(per(28, 40) * 1.5); expect(per(28, 40)).toBeGreaterThan(per(40, 58))
  })
})

describe('rombongan, pengunjung gerbang, dan petugas', () => {
  test('rombongan tetap berformasi: anggota selalu dalam 5 m di belakang pemimpinnya', () => {
    const c = buildCrowd(260), lead = c.findIndex((n) => n.role === 'pemimpin'), L = { ...P }, M = { ...P }
    expect(c.slice(lead + 1, lead + 1 + GROUP_SIZE).every((n) => n.role === 'rombongan')).toBe(true)
    for (const t of [0, 77, 913, 4000]) {
      crowdPose(c[lead], t, L)
      for (const m of c.slice(lead + 1, lead + 1 + GROUP_SIZE)) {
        crowdPose(m, t, M)
        expect(Math.hypot(M.x - L.x, M.z - L.z)).toBeLessThan(5)
        // di belakang: selisih posisi berlawanan dengan arah jalan pemimpin
        expect((M.x - L.x) * Math.sin(L.ry) + (M.z - L.z) * Math.cos(L.ry)).toBeLessThan(0)
      }
    }
  })
  test('kecepatan beragam: lanjut usia lebih pelan daripada jamaah lain', () => {
    const c = buildCrowd(260), v = (n: CrowdNpc) => n.ring!.w * n.ring!.r
    const tawaf = c.filter((n) => n.role === 'tawaf').map(v), lansia = c.filter((n) => n.role === 'lansia').map(v)
    expect(Math.max(...lansia)).toBeLessThan(Math.min(...tawaf))
    expect(Math.max(...tawaf) - Math.min(...tawaf)).toBeGreaterThan(0.3)
  })
  test('pengunjung gerbang berjalan di lorong: bebas dari tiang dan fasilitas, bergerak mulus tanpa melompat', () => {
    // tiang dikelompokkan per petak 8 m supaya pencarian tiang terdekat tetap cepat (sayap Raja Fahd saja punya 700 lebih tiang)
    const cell = new Map<string, [number, number][]>()
    for (const c of cols) { const k = `${Math.floor(c[0] / 8)},${Math.floor(c[1] / 8)}`; cell.set(k, [...(cell.get(k) ?? []), c as [number, number]]) }
    const nearCol = (x: number, z: number) => {
      let m = Infinity
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [cx, cz] of cell.get(`${Math.floor(x / 8) + i},${Math.floor(z / 8) + j}`) ?? []) m = Math.min(m, Math.hypot(cx - x, cz - z))
      return m
    }
    expect(GATE_ROUTES.length).toBe(6)
    for (const r of GATE_ROUTES) expect(r.pts.length).toBeGreaterThanOrEqual(3)
    const placed = FACILITIES.filter((f) => !f.drawn)
    for (const npc of buildCrowd(260).filter((n) => n.role === 'gerbang')) {
      let px = NaN, pz = NaN
      for (let k = 0; k < 4000; k++) {
        crowdPose(npc, k * 0.25, P)
        // `cols` tiang lantai dasar; tiang lantai atas diperiksa haramUpper.test.ts
        if (P.y < 5) expect(nearCol(P.x, P.z)).toBeGreaterThan(1)
        expect(Math.min(...placed.map((f) => gap(f, P.x, P.z)))).toBeGreaterThan(0.4)
        // 0,25 detik dengan kecepatan paling tinggi 1,4 m/detik: perpindahan wajar walaupun sedang berbalik atau berbelok
        if (k) expect(Math.hypot(P.x - px, P.z - pz)).toBeLessThan(1.6)
        px = P.x; pz = P.z
      }
    }
  })
  test('petugas keamanan berdiri di pos bebas tiang dan fasilitas; petugas kebersihan dan jamaah berdiri berada di tepi pelataran', () => {
    for (const g of GUARD_POSTS) {
      expect(Math.min(...cols.map(([x, z]) => Math.hypot(x - g.pos[0], z - g.pos[1])))).toBeGreaterThan(1.2)
      for (const f of FACILITIES.filter((x) => !x.drawn)) expect(gap(f, g.pos[0], g.pos[1])).toBeGreaterThan(1)
      expect(inPoly(g.pos[0], g.pos[1], MAIN_OUTER) || inPoly(g.pos[0], g.pos[1], MATAF_POLY)).toBe(true)
    }
    for (const npc of buildCrowd(260).filter((n) => n.role === 'kebersihan' || n.role === 'berdoa')) for (const t of [0, 40, 300, 1234]) {
      crowdPose(npc, t, P)
      const rad = Math.hypot(P.x, P.z)
      expect(rad).toBeGreaterThan(MATAF.outer - 5); expect(inPoly(P.x, P.z, MATAF_POLY)).toBe(true)
    }
  })
  test('tingkat detail animasi: dekat tiap frame, sedang tiap 2 frame, jauh tiap 4 frame', () => {
    expect([lodEvery(10), lodEvery(60), lodEvery(120)]).toEqual([1, 2, 4])
  })
})

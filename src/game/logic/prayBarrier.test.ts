import { describe, expect, test } from 'bun:test'
import { crowdFor, TIMES, TIME_INFO } from '../config/timeOfDay'
import { buildCrowd } from '../data/haramCrowd'
import { HARAM_NAV } from '../data/haramNav'
import { KB_BY_ID, REVIEW_LABEL, isOfficial, sourceLine } from '../data/kb'
import { PRAY_ADAB } from './companion'
import { BARRIER, BARRIER_NEIGHBOUR, applyBarrier, barrierPush, linkWorshippers, type Worshipper } from './prayBarrier'

/** satu jamaah di titik asal menghadap +z (Ka'bah di arah +z) */
const ONE: Worshipper[] = linkWorshippers([{ x: 0, z: 0, ry: 0 }])
/** saf tiga orang rapat (1,5 m) */
const ROW: Worshipper[] = linkWorshippers([-1.5, 0, 1.5].map((x) => ({ x, z: 0, ry: 0 })))
const worshippers = (n: number, pray: number) => linkWorshippers(buildCrowd(n, 7, pray).filter((c) => c.pray && c.stand).map((c) => ({ x: c.stand!.pos[0], z: c.stand!.pos[1], ry: c.stand!.ry })))

describe('penghalang lembut di saf yang sedang shalat', () => {
  test('di luar daerah jamaah tidak ada dorongan: jauh, di belakang tumit, di samping, dan di depan tempat sujud', () => {
    expect(barrierPush(5, 5, ONE)).toBeNull()
    expect(barrierPush(0, -BARRIER.back - 0.05, ONE)).toBeNull()
    expect(barrierPush(BARRIER.side + 0.05, 0.5, ONE)).toBeNull()
    expect(barrierPush(0, BARRIER.front + 0.05, ONE)).toBeNull()
    expect(barrierPush(0, 0, [])).toBeNull()
  })
  test('di dalam daerah: didorong keluar lewat sisi terdekat', () => {
    expect(barrierPush(0, -0.3, ONE)).toMatchObject({ nx: -0, nz: -1 })            // dekat tumit: ke belakang
    const front = barrierPush(0, 1.5, ONE)!
    expect(front.nz).toBeCloseTo(1, 9); expect(front.depth).toBeCloseTo(0.2, 9)   // hampir lewat: ke depan
    const side = barrierPush(0.6, 0.7, ONE)!
    expect(side.nx).toBeCloseTo(1, 9); expect(Math.abs(side.nz)).toBeLessThan(1e-9) // dekat tepi kanan: ke kanan
    expect(barrierPush(-0.6, 0.7, ONE)!.nx).toBeCloseTo(-1, 9)
  })
  test('arah hadap diikuti: daerah di depan jamaah selalu ke arah Ka\'bah', () => {
    const w = linkWorshippers([{ x: 10, z: -4, ry: Math.PI / 2 }])   // menghadap +x
    expect(barrierPush(11.2, -4, w)).not.toBeNull()
    expect(barrierPush(8.8, -4, w)).toBeNull()
    expect(barrierPush(10, -2.8, w)).toBeNull()
  })
  test('saf rapat: tidak ada celah di antara dua jamaah, dan pemain tidak didorong ke arah tetangga', () => {
    expect(ROW.map((w) => [w.left, w.right])).toEqual([[false, true], [true, true], [true, false]])
    expect(2 * BARRIER.side).toBeGreaterThan(1.5); expect(BARRIER_NEIGHBOUR).toBeGreaterThan(1.5)
    for (let x = -1.5; x <= 1.5; x += 0.05) for (const z of [0, 0.6, 1.2]) {
      const p = barrierPush(x, z, ROW)!
      expect(p).not.toBeNull()
      // di tengah saf hanya boleh keluar ke depan atau ke belakang
      if (Math.abs(x) < 0.7) expect(Math.abs(p.nx)).toBeLessThan(1e-9)
    }
    // di ujung saf boleh keluar ke samping (memutar lewat ujung saf)
    expect(barrierPush(2.2, 0.6, ROW)!.nx).toBeCloseTo(1, 9)
  })
  test('kecepatan: gerak ke dalam dibuang, dorongan keluar membesar dengan kedalaman dan dibatasi, gerak menyamping tetap', () => {
    const p = { nx: 0, nz: -1, depth: 0.2 }
    const [vx, vz] = applyBarrier(1.5, 4, p)
    expect(vx).toBeCloseTo(1.5, 9); expect(vz).toBeCloseTo(-(1.2 + 0.2 * 5), 9)
    expect(applyBarrier(0, -1, p)[1]).toBeCloseTo(-1 - 2.2, 9)
    expect(Math.hypot(...applyBarrier(0, 0, { nx: 1, nz: 0, depth: 9 }))).toBeCloseTo(3.2, 9)
  })
  test('simulasi: pemain yang berjalan lurus menembus saf dari depan atau dari belakang tidak pernah mencapai badan jamaah', () => {
    for (const [z0, dir] of [[4, -1], [-3, 1]] as const) for (const x0 of [-1.5, -0.7, 0, 0.4, 1.5]) {
      let x = x0, z = z0, closest = Infinity
      for (let i = 0; i < 600; i++) {
        let vx = 0, vz = dir * 4.2
        const p = barrierPush(x, z, ROW)
        if (p) [vx, vz] = applyBarrier(vx, vz, p)
        x += vx / 60; z += vz / 60
        closest = Math.min(closest, ...ROW.map((w) => Math.hypot(w.x - x, w.z - z)))
      }
      expect({ x0, z0, ok: closest > 0.55 }).toEqual({ x0, z0, ok: true })
      // tetap di sisi tempat ia datang: tidak menyeberangi saf
      expect(Math.sign(z - 0.6)).toBe(Math.sign(z0 - 0.6))
    }
  })
  test('pada tiap susunan permainan: penghalang tidak menyentuh ruas peta lantai dasar mana pun, jadi rute dan autopilot tidak terganggu', () => {
    const walks = HARAM_NAV.edges.flatMap((e) => { const a = HARAM_NAV.nodes.find((n) => n.id === e.a)!, b = HARAM_NAV.nodes.find((n) => n.id === e.b)!; return a.floor === 0 && b.floor === 0 ? [[a.pos, b.pos]] : [] })
    // jumlah dasar kerumunan per kualitas grafis (state/store.ts: QUALITY); tidak diimpor supaya uji ini tidak membuat store
    for (const base of [60, 140, 260]) for (const t of TIMES) for (const sepi of [false, true]) {
      const list = worshippers(crowdFor(base, t, sepi), TIME_INFO[t].pray)
      expect(list.length).toBeGreaterThanOrEqual(3)
      for (const [a, b] of walks) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5); for (let k = 0; k <= n; k++) expect(barrierPush(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, list)).toBeNull() }
    }
  })
})

describe('kalimat adab mutawwif', () => {
  test('diambil dari knowledge base (topik adab di Masjidil Haram), satu kalimat, dan topiknya belum ditinjau', () => {
    const t = KB_BY_ID[PRAY_ADAB.topic]
    expect(t.id).toBe('adabHaram'); expect(t.points).toContain(PRAY_ADAB.text)
    expect(PRAY_ADAB.text).toContain('di depan orang yang sedang shalat')
    expect(PRAY_ADAB.text.split('. ').length).toBe(1)
    expect(t.review).toBe('BELUM_DITINJAU'); expect(isOfficial(t)).toBe(false); expect(sourceLine(t)).toContain(REVIEW_LABEL.BELUM_DITINJAU)
  })
})

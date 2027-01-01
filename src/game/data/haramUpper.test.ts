import { MATAF_Y } from '../config/turunMataf'
import { describe, expect, test } from 'bun:test'
import { RING_ROOF, inMainHall, inPoly } from '../config/haram'
import { fromFahd } from '../config/haram'
import { MEZ_Y } from '../config/fahd'
import { INNER_ESC, INNER_FOOT, INNER_RIDES, INNER_WELL, MID_ESC, innerAt, innerLane } from '../config/haramEscalators'
import { crowdFor, TIMES, timeInfo } from '../config/timeOfDay'
import { QUALITY } from '../state/store'
import { buildCrowd, crowdPose, crowdShare, type CrowdNpc, type CrowdPose } from './haramCrowd'
import { GROUND_WALLS, UPPER_RAILS, blockedAt, escalatorHeight, inEscalatorWell, inShaft } from './haramObstacles'
import { PRAY_SHARE } from './haramPrayer'
import { BALCONY_STANDS, LIFT_RIDE, UPPER_WALKS, WHEEL_MIN_CROWD, WHEEL_TRIP, balconySpot, buildTrip, escalatorTrip, tripPose, type TripPose } from './haramUpper'
import { INTERIOR, UPPER_Y } from './interior'

const P: CrowdPose = { x: 0, z: 0, ry: 0, moving: false, y: 0 }
const T = { x: 0, y: 0, z: 0, ry: 0, moving: false, hidden: false } as TripPose
/** semua susunan kerumunan yang bisa muncul: jumlah × bagian zona shalat menurut waktu, dan dunia tanpa pilihan waktu */
const SETUPS: [number, number][] = [...new Map([...Object.values(QUALITY).flatMap((q) => TIMES.flatMap((t) => [false, true].map((sepi) => [crowdFor(q.haram, t, sepi), timeInfo(t).pray] as [number, number]))), ...Object.values(QUALITY).map((q) => [q.crowd, PRAY_SHARE] as [number, number])].map((s) => [s.join('|'), s])).values()]
/** lama yang perlu disapu supaya seluruh jalur seorang NPC terlewati, dan jarak antarcontoh waktu */
function sweep(n: CrowdNpc): [number, number] {
  if (n.trip) return [n.trip.len, 0.2]
  if (n.path) return [(2 * n.path.len) / n.path.v, 0.3]
  if (n.ring) return [(2 * Math.PI) / n.ring.w, 1]
  return [1, 1]
}

describe('benda padat sebagai data', () => {
  test('dikenali: dinding, tiang, Ka\'bah, poros lift, bukaan eskalator, udara kosong; lantai dan eskalator sah', () => {
    const [a, b] = GROUND_WALLS[0]
    expect(blockedAt((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)).toBe('dinding luar')
    expect(blockedAt(0, MATAF_Y, 0)).toBe("Ka'bah atau Hijir Ismail"); expect(blockedAt(0, 0, 0)).toContain('tidak ada lantai')
    expect(blockedAt(INTERIOR.lift[0], 0, INTERIOR.lift[1])).toBe('poros lift'); expect(blockedAt(INTERIOR.lift[0], UPPER_Y, INTERIOR.lift[1])).toBe('poros lift')
    expect(blockedAt(0, UPPER_Y, 30)).toBe('tidak ada lantai')
    // bukaan eskalator dalam di lantai atas (di antara kedua lajur), dan badan eskalator di lantai dasar
    const well = innerAt(MID_ESC[0], INNER_WELL.u0 + 2, MID_ESC[0].b), body = innerAt(INNER_ESC[0], INNER_FOOT - 3, innerLane(INNER_ESC[0], true))
    expect(blockedAt(well[0], UPPER_Y, well[1])).toBe('bukaan eskalator')
    expect(blockedAt(-60, 4, 10)).toBe('melayang di luar eskalator')
    expect(blockedAt(body[0], 0, body[1])).toBe('badan eskalator')
    // mezanin: lantainya sah, di sebelahnya udara
    const lantaiMez = fromFahd(31, 14), udara = fromFahd(24, 16); expect(blockedAt(lantaiMez[0], MEZ_Y, lantaiMez[1])).toBeNull(); expect(blockedAt(udara[0], MEZ_Y, udara[1])).toBe('melayang di luar eskalator')
    expect(blockedAt(-62, MATAF_Y, 10)).toBeNull(); expect(blockedAt(-89.5, UPPER_Y, 8)).toBeNull()
    const up = INNER_RIDES.find((r) => r.up)!
    expect(blockedAt((up.from[0] + up.to[0]) / 2, (up.from[1] + up.to[1]) / 2, (up.from[2] + up.to[2]) / 2)).toBeNull()
    expect(blockedAt((up.from[0] + up.to[0]) / 2, 1.2, (up.from[2] + up.to[2]) / 2)).toBe('tidak di permukaan eskalator')
    expect(escalatorHeight(up.to[0], up.to[2])).toBeCloseTo(up.to[1], 6)
    expect(UPPER_RAILS.length).toBeGreaterThan(8); expect(inShaft(...INTERIOR.lift)).toBe(true); expect(inEscalatorWell(well[0], well[1])).toBe(true); expect(inEscalatorWell(-84, -4)).toBe(false)
  })
})

describe('UJI SELURUH JALUR NPC terhadap dinding, tiang, pagar dan lubang lantai', () => {
  test('tidak ada satu pun orang, pada susunan mana pun dan sepanjang jalurnya, yang menembus benda padat atau berdiri tanpa lantai', () => {
    let checked = 0
    const upper = new Set<string>()
    for (const [n, pray] of SETUPS) for (const npc of buildCrowd(n, 7, pray)) {
      const [len, dt] = sweep(npc)
      for (let t = 0; t <= len; t += dt) {
        crowdPose(npc, t, P)
        if (P.hidden) continue
        checked++
        const why = blockedAt(P.x, P.y, P.z)
        if (why) throw new Error(`${npc.role} (jumlah ${n}) pada t=${t.toFixed(1)}: ${why} di ${P.x.toFixed(1)}, ${P.y.toFixed(1)}, ${P.z.toFixed(1)}`)
        if (P.y > 9) upper.add(npc.role)
      }
    }
    expect(checked).toBeGreaterThan(500_000)
    expect([...upper].sort()).toEqual(['balkon', 'eskalator', 'gerbang', 'lantai2'])
  }, 30000) // uji menyeluruh ini berat: di mesin yang lambat melewati batas bawaan 5 detik
  test('kursi roda: seluruh perjalanannya bebas benda padat, dan tidak pernah berada di eskalator, tangga atau ramp', () => {
    let hidden = 0, up = 0
    for (let t = 0; t <= WHEEL_TRIP.len; t += 0.1) {
      const p = tripPose(WHEEL_TRIP, t, T)
      if (p.hidden) { hidden++; continue }
      expect({ t, why: blockedAt(p.x, p.y, p.z) }).toEqual({ t, why: null })
      // hanya di lantai dasar atau lantai atas: perpindahan lantai selalu lewat lift (tidak digambar)
      expect(p.y === 0 || p.y === UPPER_Y).toBe(true)
      if (p.y > 9) up++
    }
    expect(hidden).toBeGreaterThan(0); expect(up).toBeGreaterThan(100)
    expect(WHEEL_TRIP.legs.some((l) => l.kind === 'ride')).toBe(false)
    const rides = WHEEL_TRIP.legs.filter((l) => l.kind === 'hidden')
    expect(rides.length).toBe(2); expect(rides.map((l) => l.to)).toEqual([2, 1])
    for (const l of rides) { expect(l.dur).toBe(LIFT_RIDE); expect(Math.hypot(l.a[0] - INTERIOR.liftDoor[0], l.a[2] - INTERIOR.liftDoor[1])).toBeLessThan(0.01); expect(Math.hypot(l.b[0] - INTERIOR.liftDoor[0], l.b[2] - INTERIOR.liftDoor[1])).toBeLessThan(0.01) }
    // sebelum masuk lift selalu menunggu di depan pintu, dan kabin dipanggil ke lantai itu
    expect(WHEEL_TRIP.legs.filter((l) => l.kind === 'wait' && l.lift !== undefined).map((l) => l.lift)).toEqual([1, 2])
    expect(WHEEL_MIN_CROWD).toBeLessThanOrEqual(QUALITY.low.crowd)
  })
})

describe('perjalanan antarlantai', () => {
  test('naik-turun eskalator: naik hanya di eskalator naik, turun hanya di eskalator turun, selama itu berdiri diam, lama sama dengan eskalator pemain', () => {
    for (let k = 0; k < 4; k++) {
      // orang bernomor genap memakai kelompok selatan, yang ganjil kelompok utara
      const s = INNER_ESC[k % 2].id, ruas = (['', '2'] as const).map((e) => INNER_RIDES.filter((r) => r.group === `${s}${e}`)), urut = [ruas[0][0], ruas[1][0], ruas[1][1], ruas[0][1]]
      const trip = escalatorTrip(k, 0, 1.1), rides = trip.legs.filter((l) => l.kind === 'ride')
      expect(rides.map((l) => [l.a[1], l.b[1]])).toEqual([[0, MEZ_Y], [MEZ_Y, UPPER_Y], [UPPER_Y, MEZ_Y], [MEZ_Y, 0]])
      rides.forEach((l, i) => { expect(l.a[0]).toBe(urut[i].from[0]); expect(l.dur).toBe(urut[i].seconds) })
      let prev = { ...tripPose(trip, 0, T) }
      for (let t = 0.1; t <= trip.len * 2; t += 0.1) {
        const p = tripPose(trip, t, T)
        if (p.leg.kind === 'ride') expect(p.moving).toBe(false)
        // tanpa lompatan: paling cepat di eskalator (±3,4 m/detik)
        expect(Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z)).toBeLessThan(0.6)
        prev = { ...p }
      }
    }
  })
  test('susunan perjalanan: melingkar, waktu tiap leg bersambung, dan posisi berulang tiap putaran', () => {
    for (const trip of [escalatorTrip(1, 3, 1), WHEEL_TRIP]) {
      let t = 0
      for (const l of trip.legs) { expect(l.t0).toBeCloseTo(t, 9); expect(l.dur).toBeGreaterThan(0); t += l.dur }
      expect(trip.len).toBeCloseTo(t, 9)
      const a = { ...tripPose(trip, 17.3, T) }, b = { ...tripPose(trip, 17.3 + trip.len * 2, T) }
      expect(b.x).toBeCloseTo(a.x, 6); expect(b.y).toBeCloseTo(a.y, 6); expect(b.z).toBeCloseTo(a.z, 6)
    }
    const tiny = buildTrip([{ p: [0, 0], y: 0, pause: 2 }, { p: [4, 0], y: 0 }], 2)
    expect(tiny.legs.map((l) => l.kind)).toEqual(['wait', 'walk', 'walk']); expect(tiny.len).toBe(6)
  })
  test('lantai atas: jalur jalan-jalan dan tempat berdiri balkon berada di atas pelat, menghadap Ka\'bah dari balkon', () => {
    for (const w of UPPER_WALKS) for (const [x, z] of w) expect(inPoly(x, z, RING_ROOF) || inMainHall(x, z)).toBe(true)
    expect(BALCONY_STANDS.length).toBeGreaterThanOrEqual(4)
    for (const s of BALCONY_STANDS) {
      expect(blockedAt(s.pos[0], UPPER_Y, s.pos[1])).toBeNull()
      expect(Math.sin(s.ry)).toBeCloseTo(-s.pos[0] / Math.hypot(...s.pos), 9)
      for (const o of BALCONY_STANDS) if (o !== s) expect(Math.hypot(o.pos[0] - s.pos[0], o.pos[1] - s.pos[1])).toBeGreaterThan(1.2)
      // tidak bertumpuk dengan tempat berhenti pejalan eskalator dan kursi roda
      for (const d of [0, -1.3, 1.3, -3.4]) { const q = balconySpot(d); expect(Math.hypot(q[0] - s.pos[0], q[1] - s.pos[1])).toBeGreaterThan(1.2) }
    }
  })
  test('pembagian peran: pada tiap susunan ada orang di lantai atas, dan jumlah keseluruhan tetap', () => {
    for (const [n, pray] of SETUPS) {
      const s = crowdShare(n, pray)
      expect(s.eskalator).toBeGreaterThanOrEqual(1); expect(s.lantai2).toBeGreaterThanOrEqual(1); expect(s.balkon).toBeGreaterThanOrEqual(1)
      expect(Object.values(s).reduce((a, b) => a + b, 0)).toBe(n)
      const c = buildCrowd(n, 7, pray)
      expect(c.filter((x) => x.role === 'eskalator').every((x) => x.trip)).toBe(true)
      expect(c.filter((x) => x.role === 'lantai2' || x.role === 'balkon').every((x) => x.y === UPPER_Y)).toBe(true)
    }
    expect(crowdShare(10).eskalator).toBe(0)
  })
})

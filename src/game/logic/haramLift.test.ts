import { describe, expect, test } from 'bun:test'
import { MATAF_Y } from '../config/turunMataf'
import { INTERIOR, UPPER_Y } from '../data/interior'
import { LIFT, LIFTS, cabinStands, callLift, doorAt, liftFloor, inCabin, inDoorway, liftCall, liftIndicator, liftRigs, liftStart, liftStep, liftTravel, liftY, nearestLift, type LiftCtx, type LiftState } from './haramLift'

const EMPTY: LiftCtx = { inside: false, blocking: false }, INSIDE: LiftCtx = { inside: true, blocking: false }
/** jalankan mesin selama `sec` detik dengan langkah 1/60 */
function run(s: LiftState, sec: number, ctx = EMPTY, seen?: (s: LiftState) => void): LiftState {
  for (let i = 0; i < Math.round(sec * 60); i++) { s = liftStep(s, 1 / 60, ctx); seen?.(s) }
  return s
}

/** nomor lantai lift barat: 0 Mataf, 1 lantai dasar, 2 lantai atas */
describe('lift Masjidil Haram', () => {
  test('memanggil lift di lantai yang sama membuka pintu', () => {
    let s = liftCall(liftStart(1), 1)
    expect(s.phase).toBe('opening')
    s = run(s, LIFT.door + 0.1)
    expect(s.phase).toBe('open')
    expect(doorAt(s, 1)).toBe(1)
    expect(doorAt(s, 2)).toBe(0)
  })

  test('perjalanan penuh: masuk, pilih lantai atas, pintu menutup, kabin naik, pintu membuka di atas', () => {
    let s = run(liftCall(liftStart(1), 1), LIFT.door + 0.1)
    s = liftCall(s, 2)
    const phases: string[] = []
    let maxDoorWhileMoving = 0, lastY = 0, monotonic = true
    s = run(s, LIFT.door * 2 + LIFT.travel + 0.5, INSIDE, (x) => {
      if (phases[phases.length - 1] !== x.phase) phases.push(x.phase)
      if (x.phase === 'moving') { maxDoorWhileMoving = Math.max(maxDoorWhileMoving, x.door, doorAt(x, 1), doorAt(x, 2)); if (liftY(x) < lastY - 1e-9) monotonic = false; lastY = liftY(x) }
    })
    expect(phases).toEqual(['closing', 'moving', 'opening', 'open'])
    expect(maxDoorWhileMoving).toBe(0) // kabin tidak pernah bergerak dengan pintu terbuka
    expect(monotonic).toBe(true)
    expect(s.floor).toBe(2)
    expect(liftY(s)).toBe(UPPER_Y)
    expect(doorAt(s, 2)).toBe(1)
    expect(doorAt(s, 1)).toBe(0)
  })

  test('pintu tidak menutup selama ada orang di ambang pintu, dan membuka lagi bila terhalang saat menutup', () => {
    let s = run(liftCall(liftStart(1), 1), LIFT.door + 0.1)
    s = liftCall(s, 2)
    s = run(s, 10, { inside: false, blocking: true })
    expect(s.phase).toBe('open')
    s = run(s, LIFT.door / 2, INSIDE)
    expect(s.phase).toBe('closing')
    s = run(s, 0.1, { inside: true, blocking: true })
    expect(s.phase).toBe('opening')
    expect(liftY(s)).toBe(0)
  })

  test('kabin kosong menutup sendiri; kabin berisi tetap terbuka sampai lantai dipilih', () => {
    const open = run(liftCall(liftStart(1), 1), LIFT.door + 0.1)
    expect(run(open, LIFT.hold + LIFT.door + 0.5).phase).toBe('closed')
    expect(run(open, 60, INSIDE).phase).toBe('open')
  })

  test('memanggil dari lantai lain: kabin datang lalu membuka pintu di lantai pemanggil', () => {
    let s = liftCall(liftStart(1), 2)
    s = run(s, LIFT.travel + LIFT.door + 0.3)
    expect(s.floor).toBe(2)
    expect(s.phase).toBe('open')
  })

  test('permintaan selama perjalanan diabaikan dan lantai tak dikenal ditolak', () => {
    let s = run(liftCall(liftStart(1), 2), 1)
    expect(s.phase).toBe('moving')
    expect(liftCall(s, 1)).toBe(s)
    expect(liftCall(liftStart(1), 3)).toEqual(liftStart(1))
  })

  test('pijakan poros di lantai atas ada sejak awal dan hanya hilang selama kabin bergerak', () => {
    // permainan dibuka lagi di dalam kabin lantai atas: pijakan sudah ada sebelum bingkai pertama
    expect(cabinStands(liftStart(2))).toBe(true); expect(cabinStands(liftStart(1))).toBe(true)
    for (const from of [1, 2]) {
      let off = 0
      run(liftCall(liftStart(from), 3 - from), LIFT.travel + LIFT.door + 0.3, INSIDE, (x) => {
        if (!cabinStands(x)) off++
        // kabin di antara dua lantai: tidak pernah ada pijakan yang menghalangi
        if (liftY(x) > 0 && liftY(x) < UPPER_Y) expect(cabinStands(x)).toBe(false)
      })
      expect(off).toBeGreaterThan(LIFT.travel * 60 - 5)
    }
  })

  test('indikator menunjukkan lantai kabin dan arah selama bergerak', () => {
    let s = liftStart(1)
    expect(liftIndicator(s)).toBe('D')
    s = run(liftCall(s, 2), 0.5)
    expect(liftIndicator(s)).toBe('▲ D')
    s = run(s, LIFT.travel - 1)
    expect(liftIndicator(s)).toBe('▲ 1')
    s = run(s, 2)
    expect(liftIndicator(s)).toBe('1')
  })

  test('tapak kabin dan ambang pintu: titik tunggu di depan pintu berada di luar keduanya', () => {
    const [lx, lz] = INTERIOR.lift
    expect(inCabin(lx, lz)).toBe(true)
    expect(inCabin(...INTERIOR.liftDoor)).toBe(false)
    expect(inDoorway(...INTERIOR.liftDoor)).toBe(false)
    expect(inDoorway(lx + LIFT.half + 0.3, lz)).toBe(true)
    expect(inDoorway(lx + LIFT.half + 0.3, lz + 1.4)).toBe(false)
  })

  test("enam lift: barat, timur, Gerbang Raja Fahd, Perluasan Raja Abdullah, Al-Arqam dan Marwah; keadaannya terpisah, kecepatan kabinnya sama", () => {
    expect(LIFTS.map((l) => l.id)).toEqual(['barat', 'timur', 'fahd', 'abdullah', 'arqam', 'marwah'])
    callLift(1, 'arqam')
    expect(liftRigs.arqam.s.target).toBe(1); expect(liftRigs.marwah.s.target).toBe(0); expect(liftRigs.barat.s.target).toBe(1)
    liftRigs.arqam.s = liftStart(0)
    for (const l of LIFTS) {
      for (let f = 1; f < l.ys.length; f++) expect((l.ys[f] - l.ys[f - 1]) / liftTravel(l, f - 1, f)).toBeCloseTo(UPPER_Y / LIFT.travel, 6)
      // pusat di dalam kabin; titik tunggu di depan pintu, di luar kabin dan ambang; titik di belakang poros bukan ambang
      expect(inCabin(...l.at, l)).toBe(true); expect(inCabin(...l.stand, l)).toBe(false); expect(inDoorway(...l.stand, l)).toBe(false)
      const p = (a: number): [number, number] => [l.at[0] + l.door[0] * a, l.at[1] + l.door[1] * a]
      expect(inDoorway(...p(LIFT.half + 0.4), l)).toBe(true); expect(inDoorway(...p(-LIFT.half - 0.4), l)).toBe(false)
      expect((l.stand[0] - l.at[0]) * l.door[0] + (l.stand[1] - l.at[1]) * l.door[1]).toBeCloseTo(2.8, 6)
      expect(nearestLift(...l.stand).id).toBe(l.id)
      // naik sampai lantai teratas lift itu sendiri; lift Raja Fahd berhenti di tiga lantai
      const last = l.ys.length - 1, travel = liftTravel(l, 0, last)
      let s = liftCall(liftStart(0), last, l), sec = 0
      while (s.phase !== 'open' && sec < 60) { s = liftStep(s, 1 / 60, EMPTY, travel); sec += 1 / 60 }
      expect(s.floor).toBe(last); expect(liftY(s, l.ys)).toBe(l.ys[last]); expect(sec).toBeCloseTo(travel + LIFT.door, 0)
    }
    expect(LIFTS.map((l) => l.ys.length)).toEqual([3, 2, 3, 2, 2, 2])
  })

  test('lift barat turun ke lantai Mataf dan lift timur menghubungkan Mataf dengan lantai dasar', () => {
    const [barat, timur] = LIFTS
    let s = run(liftCall(liftStart(1), 0), 12); expect(s.floor).toBe(0); expect(liftY(s)).toBe(MATAF_Y); expect(liftIndicator(s)).toBe('M')
    expect(barat.ys).toEqual([MATAF_Y, 0, UPPER_Y]); expect(timur.ys).toEqual([MATAF_Y, 0])
    // nomor lantai diambil dari tinggi pemain, bukan dari urutannya
    expect([MATAF_Y, 0, UPPER_Y].map((y) => liftFloor(barat, y))).toEqual([0, 1, 2]); expect(liftFloor(timur, 0.05)).toBe(1)
  })
})

import { describe, expect, test } from 'bun:test'
import { INTERIOR, UPPER_Y } from '../data/interior'
import { LIFT, doorAt, inCabin, inDoorway, liftCall, liftIndicator, liftStart, liftStep, liftY, type LiftCtx, type LiftState } from './haramLift'

const EMPTY: LiftCtx = { inside: false, blocking: false }, INSIDE: LiftCtx = { inside: true, blocking: false }
/** jalankan mesin selama `sec` detik dengan langkah 1/60 */
function run(s: LiftState, sec: number, ctx = EMPTY, seen?: (s: LiftState) => void): LiftState {
  for (let i = 0; i < Math.round(sec * 60); i++) { s = liftStep(s, 1 / 60, ctx); seen?.(s) }
  return s
}

describe('lift Masjidil Haram', () => {
  test('memanggil lift di lantai yang sama membuka pintu', () => {
    let s = liftCall(liftStart(0), 0)
    expect(s.phase).toBe('opening')
    s = run(s, LIFT.door + 0.1)
    expect(s.phase).toBe('open')
    expect(doorAt(s, 0)).toBe(1)
    expect(doorAt(s, 1)).toBe(0)
  })

  test('perjalanan penuh: masuk, pilih lantai atas, pintu menutup, kabin naik, pintu membuka di atas', () => {
    let s = run(liftCall(liftStart(0), 0), LIFT.door + 0.1)
    s = liftCall(s, 1)
    const phases: string[] = []
    let maxDoorWhileMoving = 0, lastY = 0, monotonic = true
    s = run(s, LIFT.door * 2 + LIFT.travel + 0.5, INSIDE, (x) => {
      if (phases[phases.length - 1] !== x.phase) phases.push(x.phase)
      if (x.phase === 'moving') { maxDoorWhileMoving = Math.max(maxDoorWhileMoving, x.door, doorAt(x, 0), doorAt(x, 1)); if (liftY(x) < lastY - 1e-9) monotonic = false; lastY = liftY(x) }
    })
    expect(phases).toEqual(['closing', 'moving', 'opening', 'open'])
    expect(maxDoorWhileMoving).toBe(0) // kabin tidak pernah bergerak dengan pintu terbuka
    expect(monotonic).toBe(true)
    expect(s.floor).toBe(1)
    expect(liftY(s)).toBe(UPPER_Y)
    expect(doorAt(s, 1)).toBe(1)
    expect(doorAt(s, 0)).toBe(0)
  })

  test('pintu tidak menutup selama ada orang di ambang pintu, dan membuka lagi bila terhalang saat menutup', () => {
    let s = run(liftCall(liftStart(0), 0), LIFT.door + 0.1)
    s = liftCall(s, 1)
    s = run(s, 10, { inside: false, blocking: true })
    expect(s.phase).toBe('open')
    s = run(s, LIFT.door / 2, INSIDE)
    expect(s.phase).toBe('closing')
    s = run(s, 0.1, { inside: true, blocking: true })
    expect(s.phase).toBe('opening')
    expect(liftY(s)).toBe(0)
  })

  test('kabin kosong menutup sendiri; kabin berisi tetap terbuka sampai lantai dipilih', () => {
    const open = run(liftCall(liftStart(0), 0), LIFT.door + 0.1)
    expect(run(open, LIFT.hold + LIFT.door + 0.5).phase).toBe('closed')
    expect(run(open, 60, INSIDE).phase).toBe('open')
  })

  test('memanggil dari lantai lain: kabin datang lalu membuka pintu di lantai pemanggil', () => {
    let s = liftCall(liftStart(0), 1)
    s = run(s, LIFT.travel + LIFT.door + 0.3)
    expect(s.floor).toBe(1)
    expect(s.phase).toBe('open')
  })

  test('permintaan selama perjalanan diabaikan dan lantai tak dikenal ditolak', () => {
    let s = run(liftCall(liftStart(0), 1), 1)
    expect(s.phase).toBe('moving')
    expect(liftCall(s, 0)).toBe(s)
    expect(liftCall(liftStart(0), 2)).toEqual(liftStart(0))
  })

  test('indikator menunjukkan lantai kabin dan arah selama bergerak', () => {
    let s = liftStart(0)
    expect(liftIndicator(s)).toBe('D')
    s = run(liftCall(s, 1), 0.5)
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
})

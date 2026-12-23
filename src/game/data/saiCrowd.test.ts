import { describe, expect, test } from 'bun:test'
import { crowdFor, TIMES } from '../config/timeOfDay'
import { MASAA, MASAA_MID_X } from '../config/world'
import { inCorridor } from '../logic/sai'
import { QUALITY } from '../state/store'
import { JOG, LANE_MAX, LANE_MIN, TURN_MARWAH, TURN_SAFA, WHEEL_HALF, WHEEL_LANES, buildSai, inGreen, saiPose, wheelPose, type SaiPose } from './saiCrowd'

const CFG = { x0: MASAA.x0, x1: MASAA.x1, safaZ: MASAA.safaZ, marwahZ: MASAA.marwahZ, greenZ0: MASAA.greenZ0, greenZ1: MASAA.greenZ1 }
/** semua jumlah jamaah sa'i yang bisa muncul: sepertiga kerumunan tiap kualitas × tiap waktu */
const COUNTS = [...new Set(Object.values(QUALITY).flatMap((q) => TIMES.flatMap((t) => [false, true].map((sepi) => crowdFor(Math.round(q.crowd / 3), t, sepi)))))].sort((a, b) => a - b)
const ALL = COUNTS.flatMap((n) => buildSai(n))
const P: SaiPose = { x: 0, z: 0, ry: 0, jog: false, leg: 'marwah' }
const DT = 0.5

describe('kerumunan sa\'i', () => {
  test('susunan tetap untuk jumlah yang sama, dan jumlahnya tepat', () => {
    for (const n of COUNTS) expect(buildSai(n).length).toBe(n)
    expect(JSON.stringify(buildSai(47))).toBe(JSON.stringify(buildSai(47)))
    expect(ALL.some((n) => n.female)).toBe(true); expect(ALL.some((n) => !n.female)).toBe(true)
  })
  test('semua orang selalu di dalam Mas\'a, sepanjang satu putaran penuh tiap orang', () => {
    let checked = 0
    for (const n of ALL) for (let t = 0; t <= n.period + DT; t += DT) {
      saiPose(n, t, P); checked++
      if (!inCorridor(P.x, P.z, CFG) || P.x < MASAA.x0 + 2 || P.x > MASAA.x1 - 2 || P.z > TURN_SAFA + 1e-6 || P.z < TURN_MARWAH - 1e-6) throw new Error(`di luar Mas'a: ${P.x.toFixed(1)}, ${P.z.toFixed(1)} pada t=${t}`)
    }
    expect(checked).toBeGreaterThan(500_000)
  })
  test('bolak-balik Safa–Marwah, bukan acak: tiap orang menempuh urutan Safa → Marwah → Safa dan geraknya tidak pernah melompat', () => {
    for (const n of ALL) {
      expect(n.segs.map((s) => s.leg).join(',')).toBe('marwah,marwah,marwah,putar,safa,safa,safa,putar')
      let zMin = Infinity, zMax = -Infinity, px = NaN, pz = NaN
      for (let t = 0; t <= n.period + DT; t += DT) {
        saiPose(n, t, P)
        zMin = Math.min(zMin, P.z); zMax = Math.max(zMax, P.z)
        if (!Number.isNaN(px)) expect(Math.hypot(P.x - px, P.z - pz)).toBeLessThanOrEqual(n.walk * JOG * DT + 1e-6)
        // menuju Marwah z berkurang, menuju Safa z bertambah
        if (!Number.isNaN(pz) && P.leg === 'marwah' && Math.abs(P.x - px) < 1e-9) expect(P.z).toBeLessThanOrEqual(pz)
        if (!Number.isNaN(pz) && P.leg === 'safa' && Math.abs(P.x - px) < 1e-9) expect(P.z).toBeGreaterThanOrEqual(pz)
        px = P.x; pz = P.z
      }
      // sampai ke kedua ujung (dalam satu langkah contoh dari titik balik)
      expect(zMax).toBeGreaterThan(TURN_SAFA - 2); expect(zMin).toBeLessThan(TURN_MARWAH + 2)
    }
  })
  test('lajur dua arah terpisah: menuju Marwah di lajur timur, kembali ke Safa di lajur barat, tidak pernah bertukar', () => {
    for (const n of ALL) for (let t = 0; t <= n.period; t += DT) {
      saiPose(n, t, P)
      if (P.leg === 'marwah') { expect(P.x).toBeGreaterThanOrEqual(MASAA_MID_X + LANE_MIN - 1e-9); expect(P.x).toBeLessThanOrEqual(MASAA_MID_X + LANE_MAX + 1e-9); expect(Math.abs(P.ry)).toBeCloseTo(Math.PI, 6) }
      if (P.leg === 'safa') { expect(P.x).toBeLessThanOrEqual(MASAA_MID_X - LANE_MIN + 1e-9); expect(P.x).toBeGreaterThanOrEqual(MASAA_MID_X - LANE_MAX - 1e-9); expect(P.ry).toBeCloseTo(0, 6) }
      // menyeberang hanya di titik balik, tepat di ujung lintasan
      if (P.leg === 'putar') expect(Math.abs(P.z - TURN_SAFA) < 1e-6 || Math.abs(P.z - TURN_MARWAH) < 1e-6).toBe(true)
    }
  })
  test('laki-laki berlari kecil hanya di antara dua lampu hijau; perempuan dan lanjut usia tidak pernah berlari', () => {
    let jogMen = 0
    for (const n of ALL) {
      for (const s of n.segs) {
        const green = s.leg !== 'putar' && inGreen((s.az + s.bz) / 2)
        expect(s.jog).toBe(green && !n.female && !n.look.elder)
        expect(s.v).toBeCloseTo(n.walk * (s.jog ? JOG : 1), 9)
        // ruas lari kecil tepat sepanjang area lampu hijau
        if (s.jog) expect(Math.abs(s.az - s.bz)).toBeCloseTo(Math.abs(MASAA.greenZ0 - MASAA.greenZ1), 9)
      }
      for (let t = 0; t <= n.period; t += DT) { saiPose(n, t, P); if (P.jog) { jogMen++; expect(n.female).toBe(false); expect(inGreen(P.z)).toBe(true) } else if (!n.female && !n.look.elder && P.leg !== 'putar') expect(inGreen(P.z) && P.z !== MASAA.greenZ0 && P.z !== MASAA.greenZ1).toBe(false) }
    }
    expect(jogMen).toBeGreaterThan(1000)
  })
  test('jalur kursi roda di tengah tidak dimasuki pejalan kaki selama kursi roda bisa berada di sana', () => {
    const zLo = Math.min(...WHEEL_LANES.flatMap((l) => [l.z0, l.z1])), zHi = Math.max(...WHEEL_LANES.flatMap((l) => [l.z0, l.z1]))
    for (const n of ALL) for (let t = 0; t <= n.period; t += DT) {
      saiPose(n, t, P)
      if (P.z >= zLo - 1 && P.z <= zHi + 1) expect(Math.abs(P.x - MASAA_MID_X)).toBeGreaterThan(WHEEL_HALF + 0.5)
    }
  })
  test('dua jamaah berkursi roda tetap di lajurnya: x tidak berubah, bolak-balik di antara ujung lajur, di dalam jalur tengah', () => {
    expect(WHEEL_LANES.length).toBe(2)
    for (const l of WHEEL_LANES) {
      expect(Math.abs(l.x - MASAA_MID_X)).toBeLessThan(WHEEL_HALF)
      let zMin = Infinity, zMax = -Infinity, pz = NaN
      for (let t = 0; t < 1400; t += 0.5) {
        const p = wheelPose(l, t)
        expect(p.x).toBe(l.x)
        zMin = Math.min(zMin, p.z); zMax = Math.max(zMax, p.z)
        if (!Number.isNaN(pz)) expect(Math.abs(p.z - pz)).toBeLessThanOrEqual(l.v * 0.5 + 1e-9)
        pz = p.z
      }
      expect(zMin).toBeGreaterThanOrEqual(Math.min(l.z0, l.z1)); expect(zMax).toBeLessThanOrEqual(Math.max(l.z0, l.z1))
      expect(zMax - zMin).toBeGreaterThan(Math.abs(l.z1 - l.z0) - 1)
    }
    // kedua kursi roda berada di lajur yang berbeda
    expect(WHEEL_LANES[0].x).not.toBe(WHEEL_LANES[1].x)
    expect(wheelPose(WHEEL_LANES[0], 0).z).toBeCloseTo(WHEEL_LANES[0].z0 + (WHEEL_LANES[0].z1 - WHEEL_LANES[0].z0) * 0.12, 6)
  })
})

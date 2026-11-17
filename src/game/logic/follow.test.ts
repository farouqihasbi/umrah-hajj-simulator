import { describe, expect, test } from 'bun:test'
import { GROUP, LEADER, countNear, followerAt, leadStep, pathLength, pointAt, progressOf, pushTrail, stepToward, trailPoint } from './follow'
import type { Pt } from './mission'

const path: Pt[] = [[0, 0], [0, 10], [10, 10]]

describe('rombongan mengikuti Tour Leader', () => {
  test('panjang dan titik di lintasan', () => {
    expect(pathLength(path)).toBe(20)
    expect(pointAt(path, 5)).toMatchObject({ x: 0, z: 5 })
    expect(pointAt(path, 15)).toMatchObject({ x: 5, z: 10 })
    expect(pointAt(path, 99)).toMatchObject({ x: 10, z: 10 })
    expect(pointAt(path, -3)).toMatchObject({ x: 0, z: 0 })
  })
  test('pemimpin berjalan bila pemain dekat dan menunggu bila pemain tertinggal', () => {
    expect(leadStep(path, 0, [1, 0], 1)).toEqual({ s: LEADER.speed, moving: true })
    expect(leadStep(path, 0, [0, -40], 1)).toEqual({ s: 0, moving: false })
  })
  test('pemimpin berhenti di ujung lintasan', () => {
    let s = 0
    for (let i = 0; i < 100; i++) s = leadStep(path, s, [pointAt(path, s).x, pointAt(path, s).z], 0.5).s
    expect(s).toBe(20)
    expect(leadStep(path, 20, [10, 10], 1).moving).toBe(false)
  })
  test('anggota rombongan berada di belakang pemimpin dan tidak bertumpuk', () => {
    const pts = [0, 1, 2, 3].map((i) => followerAt(path, 8, i))
    for (const p of pts) expect(p.z).toBeLessThan(8)
    const keys = new Set(pts.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`))
    expect(keys.size).toBe(4)
    // di awal lintasan pun tidak bertumpuk
    expect(new Set([0, 1, 2, 3].map((i) => followerAt(path, 0, i)).map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`)).size).toBe(4)
  })
})

describe('rombongan mengikuti pemain (Tour Leader)', () => {
  test('jejak hanya bertambah bila pemimpin berpindah cukup jauh, dan panjangnya dibatasi', () => {
    let t: Pt[] = []
    t = pushTrail(t, [0, 0]); t = pushTrail(t, [0.2, 0]); expect(t.length).toBe(1)
    for (let i = 1; i <= 400; i++) t = pushTrail(t, [i, 0])
    expect(t.length).toBe(GROUP.maxCrumbs)
    expect(t[t.length - 1]).toEqual([400, 0])
  })
  test('titik di belakang pemimpin mengikuti jejak, bukan garis lurus', () => {
    const t: Pt[] = [[0, 0], [10, 0], [10, 10]]
    expect(trailPoint(t, 0)).toEqual([10, 10])
    expect(trailPoint(t, 4)).toEqual([10, 6])
    expect(trailPoint(t, 15)).toEqual([5, 0])
    expect(trailPoint(t, 99)).toEqual([0, 0])
  })
  test('anggota melangkah paling jauh sebatas kecepatannya dan berhenti bila sudah sampai', () => {
    expect(stepToward([0, 0], [10, 0], 2)).toEqual({ pos: [2, 0], moving: true })
    expect(stepToward([0, 0], [1, 0], 2)).toEqual({ pos: [1, 0], moving: true })
    expect(stepToward([0, 0], [0.2, 0], 2).moving).toBe(false)
  })
  test('pemimpin yang berlari meninggalkan rombongan; hitungan dekat turun lalu pulih saat ia menunggu', () => {
    let trail: Pt[] = [], members: Pt[] = [[-2, 0], [-4, 0], [-6, 0]], leader: Pt = [0, 0]
    const tick = (dt: number) => { trail = pushTrail(trail, leader); members = members.map((m, i) => stepToward(m, trailPoint(trail, GROUP.gap * (i + 1)), GROUP.speed * dt).pos) }
    for (let i = 0; i < 100; i++) { leader = [leader[0] + 6.4 * 0.1, 0]; tick(0.1) } // lari 10 detik
    expect(countNear(members, leader)).toBeLessThan(3)
    for (let i = 0; i < 200; i++) tick(0.1) // menunggu 20 detik
    expect(countNear(members, leader)).toBe(3)
  })
})

describe('Tour Leader dan pemain yang berjalan lebih dulu', () => {
  const path: [number, number][] = [[0, 0], [0, 100], [50, 100]]
  test('jarak tempuh titik lintasan terdekat', () => {
    expect(progressOf(path, [3, 40])).toBeCloseTo(40, 6)
    expect(progressOf(path, [20, 104])).toBeCloseTo(120, 6)
    expect(progressOf(path, [0, -30])).toBe(0)
    expect(progressOf(path, [90, 100])).toBeCloseTo(150, 6)
  })
  test('pemain jauh di depan: Tour Leader tetap berjalan; pemain jauh di belakang: ia menunggu', () => {
    expect(leadStep(path, 20, [40, 100], 1)).toEqual({ s: 20 + LEADER.speed, moving: true })
    expect(leadStep(path, 60, [0, 5], 1)).toEqual({ s: 60, moving: false })
  })
})

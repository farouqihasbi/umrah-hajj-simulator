import { describe, expect, test } from 'bun:test'
import peta from '../../../docs/peta/gerbang-osm.json'
import { GATES, distSeg, type Pt } from './haram'
import { MEZ_Y } from './fahd'
import { MASAA_UP, MEZ_FLOOR, annex, annexNav, annexZ, floorAt, inAnnex } from './masaaUpper'
import { BUKAAN_TIMUR, KAKI_15, MEZ15, PAGAR_15, PELAT_15, PINTU_MASAA, PINTU_TIMUR, TANGGA_15, depanMasaa, diMezanin15 } from './pintuMasaa'
import { MASAA, fromMasaa, toMasaa } from './world'
import { HARAM_NAV_OPEN } from '../data/haramAccess'
import { HARAM_NAV, NAV_PLACES } from '../data/haramNav'
import { wheelPosts } from '../data/haramInterior'
import { LANE_MAX } from '../data/saiCrowd'
import { TITIK_KERETA } from './layananHaram'
import { findPath } from '../logic/navgraph'
import { edgeColumns, innerWalls } from '../render/haram/masaaModules'
import { MS_W, petakMasaa } from '../render/haram/fasadMasaa'

const osm = (no: string) => peta.pintu.find((p) => p.no === no)!
const lokal = (no: string) => toMasaa(...(osm(no).titik as Pt))

describe("pintu timur Mas'a dan mezanin Pintu 15", () => {
  test('letak dari peta: paling jauh 1 m di sepanjang dinding (Pintu 15: 3 m), dan pintu timur ada sebelas', () => {
    for (const p of PINTU_TIMUR) { expect(p.peta).toEqual(osm(p.no).titik as Pt); expect(Math.abs(lokal(p.no)[1] - p.z), p.no).toBeLessThan(1.05) }
    expect(osm('15').tingkat).toBe('0.5'); expect(Math.abs(lokal('15')[1] - MEZ15.z)).toBeLessThanOrEqual(3.05)
    // 13, 14, 15, 16, 17, As-Salam, 20, 21, 22, 23 dan 25 (bangunan tangga Marwah)
    expect(PINTU_TIMUR.length + GATES.filter((g) => g.on === 'masaa').length + 1 + 2).toBe(11)
  })
  test('pintu tidak tertutup tiang, dinding dalam, fasad, gerbang lain, atau bangunan naik', () => {
    const semua = [...PINTU_TIMUR.map((p) => ({ no: p.no, z: p.z, y: 0 })), { no: '15', z: MEZ15.z, y: MEZ_Y }]
    for (const { no, z } of semua) {
      for (const { p } of edgeColumns()) if (p[0] > 0) expect(Math.abs(p[2] - z), no).toBeGreaterThan(PINTU_MASAA.half + 0.6)
      for (const m of innerWalls()) if (m.p[0] > 20) expect(Math.abs(m.p[2] - z) + 1e-6, no).toBeGreaterThan(PINTU_MASAA.petak + 4 * m.s![0])
      for (const m of petakMasaa()) if (m.m === 'ms_tiang') { if (m.p[0] === MASAA.x1 + 0.5) expect(Math.abs(m.p[2] - z), no).toBeGreaterThan(PINTU_MASAA.petak + 0.5) } else if (m.ry === Math.PI / 2 && m.p[0] === MASAA.x1 + 0.5 && Math.abs(m.p[2] - z) > 0.01) expect(Math.abs(m.p[2] - z), no).toBeGreaterThan(PINTU_MASAA.petak + (MS_W[m.m as keyof typeof MS_W] * m.s![0]) / 2 - 1e-3)
      for (const g of GATES.filter((q) => q.on === 'masaa')) expect(Math.abs(toMasaa(...g.pos)[1] - z), no).toBeGreaterThan(8.5 + PINTU_MASAA.half)
      expect(inAnnex(MASAA.x1 + 1, z, PINTU_MASAA.half), no).toBe(false)
    }
    expect(BUKAAN_TIMUR).toHaveLength(7)
  })
  test('mezanin setinggi pintu tingkat 0,5 lain; orang lewat di bawahnya, dan pagarnya menutup semua tepi kecuali pintu dan tangga', () => {
    expect(MEZ15.y).toBe(MEZ_Y); expect(MEZ15.y - MEZ15.slab - 0.4).toBeGreaterThan(4); expect(MEZ15.y + 5).toBeLessThan(MASAA_UP.y)
    const tertutup = (x: number, z: number) => PAGAR_15.some(([a, b]) => distSeg(x, z, a, b) < 0.25)
    for (let z = MEZ15.z0 + 0.2; z < MEZ15.z1; z += 0.5) expect(tertutup(MEZ15.x0 + 0.1, z)).toBe(true)
    for (let x = MEZ15.x0 + 0.2; x < MASAA.x1; x += 0.5) { expect(tertutup(x, MEZ15.z0 + 0.1)).toBe(true); expect(tertutup(x, MEZ15.z1 - 0.1)).toBe(true) }
    expect(tertutup(KAKI_15 - MEZ15.run, MEZ15.z)).toBe(false)
    // kemiringan seperti tangga luar Pintu 78 dan 80, kakinya kurang dari 1,5 m dari kaki tangga di peta (way 945831623)
    expect((Math.atan2(TANGGA_15.h1, MEZ15.run) * 180) / Math.PI).toBeCloseTo(26.57, 1); expect(Math.abs(toMasaa(160, 14.5)[0] - KAKI_15)).toBeLessThan(1.5)
    // tidak menyentuh bangunan eskalator Al-Arqam, dan ada jalan selebar lebih dari 5 m di antaranya
    expect(MEZ15.z - MEZ15.lebar / 2 - annexZ(annex('arqam'))[1]).toBeGreaterThan(5)
  })
  test('lantai pemain: mezanin di atas pelat dan tangganya, lantai dasar di bawahnya, lantai satu di atasnya', () => {
    const p = fromMasaa(MASAA.x1 - 2, MEZ15.z)
    expect([0.05, MEZ_Y + 0.05, MASAA_UP.y + 0.05].map((y) => floorAt(...p, y))).toEqual([0, MEZ_FLOOR, 2])
    expect(floorAt(...TANGGA_15.top, MEZ_Y)).toBe(MEZ_FLOOR); expect(floorAt(...TANGGA_15.bottom, 0.05)).toBe(0); expect(diMezanin15(...fromMasaa(0, MEZ15.z))).toBe(false)
  })
  test('navigasi: semua pintu terjangkau, kursi roda bisa lewat pintu bernomor tetapi tidak ke mezanin, dan mezanin hanya tersambung lewat tangga luarnya', () => {
    const node = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
    for (const p of PINTU_TIMUR) { expect(NAV_PLACES.some((q) => q.id === `pm_${p.no}`)).toBe(true); expect(findPath(HARAM_NAV_OPEN, 'safa', `pm_${p.no}`, { accessible: true })).toBeTruthy() }
    expect(findPath(HARAM_NAV_OPEN, 'safa', 'pm_15_dalam')).toContain('pm_15_kaki'); expect(findPath(HARAM_NAV_OPEN, 'safa', 'pm_15_dalam', { accessible: true })).toBeNull()
    const antar = HARAM_NAV.edges.filter((e) => /^pm_15/.test(e.a) && node.get(e.a)!.floor !== node.get(e.b)!.floor); expect(antar.map((e) => e.kind)).toEqual(['stairs'])
    for (const id of ['pm_15_bordes', 'pm_15', 'pm_15_dalam', 'pm_15_balkon']) { const [x, z] = node.get(id)!.pos; expect(diMezanin15(x, z)).toBe(true); const l = toMasaa(x, z); for (const [a, b] of PAGAR_15) expect(distSeg(...l, a, b), id).toBeGreaterThan(0.6) }
  })
  test('ruas jalan lantai dasar yang baru bebas dari dinding, tiang, tonggak, tangga, bangunan naik, dan kereta listrik', () => {
    const node = new Map(HARAM_NAV.nodes.map((n) => [n.id, toMasaa(...n.pos)])), lantai = new Map(HARAM_NAV.nodes.map((n) => [n.id, n.floor])), bad: string[] = []
    const cols = edgeColumns(), posts = wheelPosts(), kereta = TITIK_KERETA.map((t) => toMasaa(...t.pos))
    for (const e of HARAM_NAV.edges.filter((q) => (/^pm_|arqam_jalan/.test(q.a) || /^pm_/.test(q.b)) && !lantai.get(q.a) && !lantai.get(q.b))) {
      const a = node.get(e.a)!, b = node.get(e.b)!
      for (let i = 0; i <= 200; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / 200, z = a[1] + ((b[1] - a[1]) * i) / 200, id = `${e.a}-${e.b}`
        if (Math.abs(x - MASAA.x1 - 0.5) < 1 && !PINTU_TIMUR.some((p) => Math.abs(p.z - z) < 0.8)) bad.push(`${id} dinding`)
        if (cols.some(({ p }) => Math.hypot(p[0] - x, p[2] - z) < 1.2)) bad.push(`${id} tiang`)
        if (Math.abs(x) < LANE_MAX && posts.some(({ p }) => Math.hypot(p[0] - x, p[2] - z) < 0.5)) bad.push(`${id} tonggak`)
        if (x > KAKI_15 - MEZ15.run && x < KAKI_15 + 0.2 && Math.abs(z - MEZ15.z) < MEZ15.lebar / 2 + 0.5) bad.push(`${id} tangga`)
        if (inAnnex(x, z, 0.4)) bad.push(`${id} bangunan naik`)
        if (kereta.some((k) => Math.abs(k[0] - x) < 1.2 && Math.abs(k[1] - z) < 2.2)) bad.push(`${id} kereta`)
      }
    }
    expect([...new Set(bad)]).toEqual([])
    expect(PELAT_15).toHaveLength(2); expect(toMasaa(...depanMasaa(0, 5))[0]).toBeCloseTo(25.5, 6); expect(annexNav(annex('arqam')).front).toEqual(HARAM_NAV.nodes.find((n) => n.id === 'arqam')!.pos)
  })
})

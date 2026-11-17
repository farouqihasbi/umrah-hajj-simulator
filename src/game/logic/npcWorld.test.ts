import { describe, expect, test } from 'bun:test'
import { HOME } from '../config/madinah'
import { blockedAt } from '../data/haramObstacles'
import { H1 } from '../data/hari1'
import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { pathLength } from './follow'
import { ROSTER, partyForChapter } from './group'
import { MARCH, SPOTS, STAND, chairPair, marchChair, marchSlot, nearestNpc, npcTag, spotFor, standing, visibleIds, walkersOf, type Placed } from './npcWorld'

const minGap = (pts: { x: number; z: number }[]) => {
  let m = Infinity
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) m = Math.min(m, Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z))
  return m
}
const by = (list: Placed[], id: string) => list.find((n) => n.id === id)!

describe('NPC penting di dunia: siapa yang tampil', () => {
  test('bab Tiba di Madinah: rombongan belum check-in, belum tampil di lobi', () => {
    expect(visibleIds(partyForChapter('c1'), 'city')).toEqual([])
  })
  test('bab Masjid Nabawi: seluruh rombongan tampil di lobi Madinah, pengemudi tidak', () => {
    const ids = visibleIds(partyForChapter('c2'), 'city')
    expect(ids).toEqual(ROSTER)
    expect(ids).not.toContain(TRAVEL_GROUP.driverId)
    expect(standing(partyForChapter('c2'), 'makkah')).toEqual([])
  })
  test('bab Miqat: jamaah dan Tour Leader di lobi Madinah; mutawwif sudah menunggu di Bir Ali', () => {
    const p = partyForChapter('c4')
    expect(visibleIds(p, 'city')).toEqual(ROSTER.filter((id) => id !== TRAVEL_GROUP.mutawwifId))
    expect(visibleIds(p, 'birali')).toEqual([TRAVEL_GROUP.mutawwifId])
  })
  test('bab perjalanan bus: semua di dalam bus, tidak ada yang berdiri di zona mana pun', () => {
    const p = partyForChapter('c5')
    for (const z of ['city', 'makkah', 'zlobby', 'bus']) expect(standing(p, z)).toEqual([])
  })
  test('di Makkah titik kumpul mengikuti keadaan rombongan: depan hotel, lalu pelataran', () => {
    expect(spotFor(partyForChapter('c6'), 'makkah')).toBe(SPOTS.zamzam)
    expect(spotFor(partyForChapter('c7'), 'makkah')).toBe(SPOTS.pelataran)
    expect(standing(partyForChapter('c6'), 'makkah').length).toBe(ROSTER.length)
    expect(standing(partyForChapter('c6'), 'city')).toEqual([])
    expect(spotFor(partyForChapter('c6'), 'zroom')).toBeNull()
  })
})

describe('NPC penting di dunia: berdiri di titik kumpul', () => {
  const cases: [string, string][] = [['c2', 'city'], ['c6', 'makkah'], ['c7', 'makkah']]
  test('tiap NPC tampil tepat sekali dan tidak ada dua orang yang bertumpuk', () => {
    for (const [c, zone] of cases) {
      const list = standing(partyForChapter(c), zone)
      expect(list.map((n) => n.id).sort()).toEqual([...ROSTER].sort())
      expect(minGap(list)).toBeGreaterThanOrEqual(0.7)
    }
  })
  test('Tour Leader di titik kumpul; jamaah menghadap Tour Leader', () => {
    for (const [c, zone] of cases) {
      const p = partyForChapter(c), list = standing(p, zone), tl = by(list, TRAVEL_GROUP.tourLeaderId), s = spotFor(p, zone)!
      expect([tl.x, tl.z]).toEqual(s.at)
      for (const id of TRAVEL_GROUP.members) {
        const n = by(list, id)
        // arah hadap menunjuk ke sisi Tour Leader (berlawanan dengan arah Tour Leader ke rombongan)
        expect(Math.sin(n.ry) * s.toGroup[0] + Math.cos(n.ry) * s.toGroup[1]).toBeCloseTo(-1, 6)
        expect((n.x - tl.x) * s.toGroup[0] + (n.z - tl.z) * s.toGroup[1]).toBeGreaterThanOrEqual(STAND.first - 1e-9)
      }
    }
  })
  test('jamaah berkursi roda didampingi: pendorong tepat di belakang kursi', () => {
    const list = standing(partyForChapter('c2'), 'city'), pair = chairPair(ROSTER)!
    expect(NPC_BY_ID[pair.rider].mobility).toBe('kursiRoda')
    expect(pair.pusher).toBe(NPC_BY_ID[pair.rider].companionId!)
    const r = by(list, pair.rider), q = by(list, pair.pusher!)
    expect(r.chair).toBe(true); expect(q.pushes).toBe(pair.rider)
    expect(Math.hypot(r.x - q.x, r.z - q.z)).toBeCloseTo(STAND.pusher, 6)
    // pendorong berada di sisi yang lebih jauh dari Tour Leader
    expect(q.x - r.x).toBeCloseTo(SPOTS.lobi.toGroup[0] * STAND.pusher, 6)
    expect(walkersOf(ROSTER)).not.toContain(pair.rider)
    expect(walkersOf(ROSTER)).not.toContain(pair.pusher!)
    expect(walkersOf(ROSTER).length).toBe(TRAVEL_GROUP.members.length - 2)
  })
  test('lobi Madinah: semua berdiri di dalam lobi, di luar meja resepsionis dan sofa', () => {
    // perabot lobi (render/madinah/City.tsx: HomeHotel): [x, z, lebar, dalam]
    const blocks: [number, number, number, number][] = [[-34, 241, 8, 1.4], [-6, 222, 4, 1.5], [-40, 220, 1.5, 4]]
    for (const n of standing(partyForChapter('c2'), 'city')) {
      expect(n.x).toBeGreaterThan(HOME.x0 + 1); expect(n.x).toBeLessThan(HOME.x1 - 1)
      expect(n.z).toBeGreaterThan(HOME.z0 + 1); expect(n.z).toBeLessThan(HOME.z1 - 1)
      for (const [bx, bz, w, d] of blocks) expect(Math.abs(n.x - bx) < w / 2 + 0.5 && Math.abs(n.z - bz) < d / 2 + 0.5).toBe(false)
    }
  })
  test('Makkah: tidak ada yang berdiri di dalam dinding, tiang atau fasilitas Masjidil Haram', () => {
    for (const c of ['c6', 'c7']) for (const n of standing(partyForChapter(c), 'makkah')) expect(blockedAt(n.x, 0, n.z)).toBeNull()
  })
  test('rombongan yang hadir sebagian tetap tersusun: tanpa pendamping, kursi roda tetap ditempatkan', () => {
    const p = partyForChapter('c2'), pair = chairPair(ROSTER)!
    const part = { ...p, npcs: { ...p.npcs, [pair.pusher!]: { ...p.npcs[pair.pusher!], region: 'kamar' } } }
    const list = standing(part, 'city')
    expect(list.length).toBe(ROSTER.length - 1)
    expect(by(list, pair.rider).chair).toBe(true)
    expect(list.some((n) => n.pushes)).toBe(false)
  })
})

describe('NPC penting di dunia: berjalan di belakang Tour Leader', () => {
  const W = walkersOf(ROSTER).length
  const group = (path: [number, number][], s: number) => {
    const c = marchChair(path, s, W)
    return [...Array.from({ length: W }, (_, k) => marchSlot(path, s, k)), c, { x: c.x - Math.sin(c.heading) * STAND.pusher, z: c.z - Math.cos(c.heading) * STAND.pusher, heading: c.heading }]
  }
  const paths = [H1.toBus, H1.toQuba, [...H1.toBus].reverse(), [...H1.toQuba].reverse()]
  test('di titik awal (belum berjalan) tidak ada yang bertumpuk, juga dengan Tour Leader', () => {
    for (const path of paths) expect(minGap([{ x: path[0][0], z: path[0][1] }, ...group(path, 0)])).toBeGreaterThanOrEqual(0.7)
  })
  test('sepanjang lintasan tidak ada yang bertumpuk', () => {
    for (const path of paths) for (let s = 0; s <= pathLength(path); s += 0.25) expect(minGap(group(path, s))).toBeGreaterThanOrEqual(0.7)
  })
  test('di lintasan lurus: dua lajur, kursi roda paling belakang di tengah', () => {
    const path: [number, number][] = [[0, 0], [0, 200]], s = 100
    for (let k = 0; k < W; k++) {
      const q = marchSlot(path, s, k)
      expect(Math.abs(q.x)).toBeCloseTo(MARCH.side, 6)
      expect(q.z).toBeLessThan(s)
    }
    const c = marchChair(path, s, W)
    expect(c.x).toBeCloseTo(0, 6)
    expect(c.z).toBeLessThan(Math.min(...Array.from({ length: W }, (_, k) => marchSlot(path, s, k).z)))
  })
})

describe('NPC penting di dunia: keterangan di HUD', () => {
  test('sapaan dan kegiatan sekarang', () => {
    expect(npcTag(partyForChapter('c2'), 'J01')).toBe(`${NPC_BY_ID.J01.short} · bersantai`)
    expect(npcTag(partyForChapter('c7'), 'TL1')).toBe('TL Farhan · menunggu rombongan')
    expect(npcTag(partyForChapter('c2'), 'X99')).toBe('')
  })
  test('NPC terdekat dalam jangkauan', () => {
    const list = standing(partyForChapter('c2'), 'city'), tl = by(list, 'TL1')
    expect(nearestNpc(list, tl.x + 0.4, tl.z, 3)).toBe('TL1')
    expect(nearestNpc(list, tl.x + 40, tl.z, 3)).toBeNull()
  })
})

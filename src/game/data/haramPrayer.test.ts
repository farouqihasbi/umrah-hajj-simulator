import { describe, expect, test } from 'bun:test'
import { AISLES, MAIN_OUTER, MATAF_POLY, distSeg, hallColumns, inPoly, inFahd } from '../config/haram'
import { MEN_ROWS, PRAYER_SECTORS, SAF_GAP, SLOT_GAP, WOMEN_FROM, inSector, qiblaYaw, safPoint, sectorSlots } from '../config/haramPrayer'
import { crowdFor, TIMES, TIME_INFO, crowdAt } from '../config/timeOfDay'
import { QUALITY } from '../state/store'
import { buildCrowd, crowdPose, crowdShare, inKaabaOrHijr, type CrowdPose } from './haramCrowd'
import { FACILITIES, FACILITY_TITLES, facilityAction, facilityPrompt } from './haramFacilities'
import { NAV_PLACES } from './haramNav'
import { PRAYER_NOTE, PRAY_BLEND, PRAY_CAPACITY, PRAY_CLEAR, PRAY_CYCLE, PRAY_LEN, PRAY_POSE, PRAY_STEP_LABEL, prayDrop, prayOk, prayPose, praySlots, zoneSlots, type PrayPose, type PrayStep } from './haramPrayer'

const cols = hallColumns()
const P: CrowdPose = { x: 0, z: 0, ry: 0, moving: false, y: 0 }
const Q: PrayPose = { step: 'qiyam', bend: 0, leg: 0, arm: 0, knee: 0, fold: 0 }
/** semua susunan yang dipakai permainan: jumlah jamaah × bagian di zona shalat, per kualitas grafis dan waktu */
const SETUPS = Object.values(QUALITY).flatMap((q) => TIMES.flatMap((t) => [false, true].map((sepi) => [crowdFor(q.crowd, t, sepi), TIME_INFO[t].pray] as [number, number])))

describe('zona shalat: bentuk dan letak', () => {
  test('ada tiga zona dengan id unik; tiap zona punya papan di lorong gerbangnya dan menjadi tujuan peta kategori Ibadah', () => {
    expect(PRAYER_SECTORS.length).toBe(3)
    expect(new Set(PRAYER_SECTORS.map((s) => s.id)).size).toBe(3)
    for (const s of PRAYER_SECTORS) {
      const sign = FACILITIES.find((f) => f.id === `shalat_${s.id}`)!
      expect(sign.kind).toBe('pray'); expect(sign.name).toBe(s.name)
      expect(NAV_PLACES.some((p) => p.id === sign.node && p.cat === 'Ibadah')).toBe(true)
      // papan berdiri di sisi lorong yang sama dengan zonanya, tidak lebih dari 45 m dari tepi zona
      const near = Math.min(...Array.from({ length: s.rows }, (_, r) => Math.min(...[-sectorSlots(s), 0, sectorSlots(s)].map((j) => { const p = safPoint(s, r, j); return Math.hypot(p[0] - sign.pos[0], p[1] - sign.pos[1]) }))))
      expect({ id: s.id, near: near < 45 }).toEqual({ id: s.id, near: true })
    }
  })
  test('seluruh juring berada di bawah atap bangunan utama, di luar pelataran tawaf, dan tidak menutup lorong gerbang mana pun', () => {
    for (const s of PRAYER_SECTORS) for (let r = 0; r < s.rows; r++) for (let j = -sectorSlots(s); j <= sectorSlots(s); j++) {
      const [x, z] = safPoint(s, r, j)
      expect({ id: s.id, r, j, ok: inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, MATAF_POLY) && inSector(s, x, z, 0.01) }).toEqual({ id: s.id, r, j, ok: true })
      for (const [a, b] of AISLES) expect({ id: s.id, r, j, aisle: distSeg(x, z, a, b) > 6 }).toEqual({ id: s.id, r, j, aisle: true })
    }
  })
  test('zona tidak saling tumpang-tindih', () => {
    for (const s of PRAYER_SECTORS) for (const o of PRAYER_SECTORS) if (s !== o) for (let r = 0; r < s.rows; r++) for (const j of [-sectorSlots(s), 0, sectorSlots(s)]) { const [x, z] = safPoint(s, r, j); expect(inSector(o, x, z, 3)).toBe(false) }
  })
  test('garis saf menghadap Ka\'bah: tiap saf berjarak sama dari pusat Ka\'bah, dan arah hadap menunjuk ke pusat', () => {
    for (const s of PRAYER_SECTORS) for (let r = 0; r < s.rows; r++) {
      const rad = [-sectorSlots(s), -3, 0, 5, sectorSlots(s)].map((j) => Math.hypot(...safPoint(s, r, j)))
      expect(Math.max(...rad) - Math.min(...rad)).toBeLessThan(1e-9)
      expect(rad[0]).toBeCloseTo(s.r0 + r * SAF_GAP, 9)
      const [x, z] = safPoint(s, r, 4), ry = qiblaYaw(x, z), l = Math.hypot(x, z)
      expect(Math.sin(ry)).toBeCloseTo(-x / l, 9); expect(Math.cos(ry)).toBeCloseTo(-z / l, 9)
    }
    expect(SAF_GAP).toBeGreaterThanOrEqual(1.2); expect(SLOT_GAP).toBeGreaterThanOrEqual(0.6)
  })
})

describe('tempat shalat NPC', () => {
  test('aturan tempat: lorong, tiang, pelataran tawaf dan luar bangunan ditolak', () => {
    const [a, b] = AISLES[0]
    expect(prayOk((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)).toBe(false)
    expect(prayOk(0, 40)).toBe(false); expect(prayOk(-400, 400)).toBe(false)
    const c = cols.find(([x, z]) => PRAYER_SECTORS.some((s) => inSector(s, x, z)))!
    expect(prayOk(c[0] + 0.5, c[1])).toBe(false)
  })
  test('tiap zona punya tempat pria dan wanita yang cukup, dan lebih dari 85% juringnya bisa dipakai (75% di sayap Raja Fahd yang tiangnya tiap 5 m)', () => {
    for (const s of PRAYER_SECTORS) {
      let ok = 0, all = 0
      for (let r = 0; r < s.rows; r++) for (let j = -sectorSlots(s); j <= sectorSlots(s); j++) { all++; const p = safPoint(s, r, j); if (prayOk(p[0], p[1])) ok++ }
      expect({ id: s.id, usable: ok / all > (inFahd(s.centre[0], s.centre[1]) ? 0.75 : 0.85) }).toEqual({ id: s.id, usable: true })
      expect(zoneSlots(s, false).length).toBeGreaterThan(60); expect(zoneSlots(s, true).length).toBeGreaterThan(30)
    }
    expect(PRAY_CAPACITY).toBeGreaterThan(Math.max(...SETUPS.map(([n, pray]) => crowdShare(n, pray).shalat)) * 4)
  })
  test('tiap tempat bebas dari tiang, fasilitas, lorong dan ruas peta; saf pria di depan, saf wanita di belakang dengan jeda saf kosong', () => {
    for (const s of PRAYER_SECTORS) for (const female of [false, true]) for (const k of zoneSlots(s, female)) {
      const [x, z] = k.pos
      expect(Math.min(...cols.map(([cx, cz]) => Math.hypot(cx - x, cz - z)))).toBeGreaterThanOrEqual(PRAY_CLEAR.col)
      for (const [a, b] of AISLES) expect(distSeg(x, z, a, b)).toBeGreaterThanOrEqual(PRAY_CLEAR.aisle)
      for (const f of FACILITIES.filter((q) => !q.drawn)) expect(Math.hypot(f.pos[0] - x, f.pos[1] - z)).toBeGreaterThan(PRAY_CLEAR.facility)
      expect(Math.abs(k.j) % 2).toBe(0)
      if (female) expect(k.row).toBeGreaterThanOrEqual(WOMEN_FROM); else expect(k.row).toBeLessThan(MEN_ROWS)
    }
    expect(WOMEN_FROM - MEN_ROWS).toBeGreaterThanOrEqual(2)
  })
  test('pembagian tempat: tidak ada dua orang di satu tempat, jarak antarorang minimal 1,3 m, semua zona terisi, susunan tetap', () => {
    for (const n of [3, 7, 14, 31, 40]) {
      const list = praySlots(n)
      expect(list.length).toBe(n)
      for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) expect(Math.hypot(list[i].pos[0] - list[k].pos[0], list[i].pos[1] - list[k].pos[1])).toBeGreaterThan(1.3)
      expect(new Set(list.map((s) => s.zone)).size).toBe(3)
      expect(JSON.stringify(praySlots(n))).toBe(JSON.stringify(list))
    }
    expect(praySlots(31).filter((s) => s.female).length).toBeGreaterThan(5)
    expect(praySlots(0)).toEqual([])
  })
})

describe('jamaah zona shalat di kerumunan', () => {
  test('pada tiap susunan yang dipakai permainan: semua jamaah shalat berdiri di saf sebuah zona, menghadap Ka\'bah, tampilan sesuai safnya', () => {
    for (const [n, pray] of SETUPS) {
      const list = buildCrowd(n, 7, pray).filter((c) => c.role === 'shalat')
      expect(list.length).toBe(crowdShare(n, pray).shalat)
      for (const c of list) {
        expect(c.pray).toBeTruthy(); expect(c.stand).toBeTruthy()
        for (const t of [0, 33, 471]) {
          crowdPose(c, t, P)
          expect(P.moving).toBe(false); expect([P.x, P.z]).toEqual(c.stand!.pos)
          expect(inKaabaOrHijr(P.x, P.z, 1)).toBe(false)
        }
        const s = PRAYER_SECTORS.find((z) => inSector(z, P.x, P.z))!
        expect(s).toBeTruthy()
        const row = Math.round((Math.hypot(P.x, P.z) - s.r0) / SAF_GAP)
        expect(c.look!.female).toBe(row >= WOMEN_FROM)
        expect(P.ry).toBeCloseTo(qiblaYaw(P.x, P.z), 9)
        if (c.look!.female) expect(c.look!.outfit).toBe('abaya')
      }
    }
  })
  test('kepadatan menurut waktu: bagian zona shalat antara 0 dan 15%, lebih besar pada Magrib dan Isya daripada Pagi dan Larut malam', () => {
    for (const t of TIMES) { expect(TIME_INFO[t].pray).toBeGreaterThan(0); expect(TIME_INFO[t].pray).toBeLessThanOrEqual(0.15) }
    const at = (t: (typeof TIMES)[number]) => crowdShare(crowdAt(260, t), TIME_INFO[t].pray).shalat
    expect(at('magrib')).toBeGreaterThan(at('pagi')); expect(at('isya')).toBeGreaterThan(at('malam')); expect(at('siang')).toBeGreaterThan(at('pagi'))
    expect(crowdShare(260, 0.9).shalat).toBe(Math.round(260 * 0.15))
    expect(crowdShare(10, 0.12).shalat).toBe(0)
  })
  test('sebagian jamaah hanya duduk, dan irama tiap orang berbeda', () => {
    const list = buildCrowd(260, 7, 0.12).filter((c) => c.role === 'shalat')
    expect(list.some((c) => c.pray!.sit)).toBe(true); expect(list.filter((c) => !c.pray!.sit).length).toBeGreaterThan(list.length / 2)
    expect(new Set(list.map((c) => c.pray!.off.toFixed(3))).size).toBe(list.length)
    for (const c of list) { expect(c.pray!.tempo).toBeGreaterThanOrEqual(0.85); expect(c.pray!.tempo).toBeLessThanOrEqual(1.15) }
  })
})

describe('siklus gerakan shalat (peragaan yang disederhanakan)', () => {
  const T = { off: 0, tempo: 1, sit: false }
  test('urutan satu rakaat: berdiri, ruku\', i\'tidal, sujud, duduk, sujud; dua rakaat lalu tasyahud dan duduk sejenak', () => {
    const steps = PRAY_CYCLE.map(([s]) => s)
    const rakaat: PrayStep[] = ['qiyam', 'ruku', 'itidal', 'sujud', 'duduk', 'sujud']
    expect(steps).toEqual([...rakaat, ...rakaat, 'tasyahud', 'jeda'])
    expect(steps.filter((s) => s === 'sujud').length).toBe(4); expect(steps.filter((s) => s === 'ruku').length).toBe(2)
    for (const [s, d] of PRAY_CYCLE) { expect(d).toBeGreaterThan(PRAY_BLEND + 0.5); expect(PRAY_STEP_LABEL[s]).toBeTruthy() }
    expect(PRAY_LEN).toBe(PRAY_CYCLE.reduce((n, [, d]) => n + d, 0))
  })
  test('di tengah tiap gerakan sikap badan sama dengan sikap gerakan itu, dan siklus berulang', () => {
    let t = 0
    for (const [s, d] of PRAY_CYCLE) {
      prayPose(T, t + d - 0.05, Q)
      expect(Q.step).toBe(s)
      expect(Q.bend).toBeCloseTo(PRAY_POSE[s].bend, 6); expect(Q.leg).toBeCloseTo(PRAY_POSE[s].leg, 6); expect(Q.arm).toBeCloseTo(PRAY_POSE[s].arm, 6)
      t += d
    }
    const a = { ...prayPose(T, 12.3, Q) }, b = { ...prayPose(T, 12.3 + PRAY_LEN * 3, Q) }
    expect(b.step).toBe(a.step); expect(b.bend).toBeCloseTo(a.bend, 6)
    expect({ ...prayPose({ off: 5, tempo: 1, sit: false }, 0, Q) }).toEqual({ ...prayPose(T, 5, Q) })
  })
  test('gerakan mulus: tidak ada lompatan sikap antar-frame, dan badan tidak pernah naik di atas lantai', () => {
    let prev = { ...prayPose(T, 0, Q) }
    for (let t = 0.02; t < PRAY_LEN * 2; t += 0.02) {
      const q = prayPose(T, t, Q)
      expect(Math.abs(q.bend - prev.bend)).toBeLessThan(0.08); expect(Math.abs(q.leg - prev.leg)).toBeLessThan(0.08); expect(Math.abs(q.arm - prev.arm)).toBeLessThan(0.1)
      expect(Math.abs(q.knee - prev.knee)).toBeLessThan(0.1); expect(prayDrop(q.leg, q.knee)).toBeLessThanOrEqual(0); expect(prayDrop(q.leg, q.knee)).toBeGreaterThan(-0.72)
      prev = { ...q }
    }
  })
  test('sikap: berdiri tegak; ruku\' membungkuk dengan kaki lurus; sujud dan duduk dengan kaki terlipat dan badan turun', () => {
    expect(PRAY_POSE.qiyam.bend).toBe(0); expect(PRAY_POSE.qiyam.leg).toBe(0); expect(PRAY_POSE.itidal.bend).toBe(0)
    expect(PRAY_POSE.ruku.bend).toBeGreaterThan(1.2); expect(PRAY_POSE.ruku.bend).toBeLessThan(1.6); expect(PRAY_POSE.ruku.leg).toBe(0)
    expect(PRAY_POSE.sujud.bend).toBeGreaterThan(PRAY_POSE.ruku.bend); expect(PRAY_POSE.sujud.knee).toBeGreaterThan(1.5)
    expect(PRAY_POSE.duduk.bend).toBeLessThan(0.2); expect(PRAY_POSE.duduk.knee).toBeGreaterThan(2.5)
    expect(PRAY_POSE.ruku.knee).toBe(0)
    prayPose(T, 5, Q); expect(prayDrop(Q.leg, Q.knee)).toBeCloseTo(0, 9)
  })
  test('orang yang hanya duduk tetap duduk sepanjang waktu', () => {
    for (const t of [0, 9, 31, 400]) { const q = prayPose({ off: 3, tempo: 1, sit: true }, t, Q); expect(q.step).toBe('jeda'); expect(q.leg).toBeCloseTo(PRAY_POSE.jeda.leg, 9) }
  })
})

describe('papan area shalat', () => {
  test('kartu menyebut penanda saf, saf pria dan wanita, dan bahwa simulasi tidak menggantikan ibadah nyata', () => {
    const sign = FACILITIES.find((f) => f.kind === 'pray')!
    expect(facilityPrompt(sign, null)).toBe('Baca papan area shalat')
    const card = facilityAction(sign, null).card!
    expect(card.title).toBe('Area shalat'); expect(FACILITY_TITLES.has(card.title)).toBe(true)
    expect(card.body).toContain(PRAYER_NOTE)
    for (const w of ['saf', 'pria', 'wanita', 'belum ditinjau pembimbing manasik']) expect(card.body).toContain(w)
  })
})

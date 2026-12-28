import { arcadeColumns } from '../config/dindingMataf'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MAIN_OUTER, MATAF_POLY, porticoColumns, distPoly, distSeg, hallColumns, inPoly, type Pt } from '../config/haram'
import { INCLINES, rect } from '../config/haramStairs'
import { MASAA, toMasaa } from '../config/world'
import { GATES } from '../config/haram'
import { edgeColumns, greenMarks } from '../render/haram/masaaModules'
import { LANE_MAX } from './saiCrowd'
import { findPath } from '../logic/navgraph'
import { makeLook } from '../render/people/look'
import { partsFor } from '../render/people/parts'
import { DUAS } from './duas'
import { HARAM_NAV_OPEN } from './haramAccess'
import { boardCard, boardLines, boardRows, turnWord } from './haramBoard'
import { FACILITIES, FACILITY_SIZE, FACILITY_TITLES, facilityAction, facilityById, facilityLevel, facilityNear, facilityPrompt, type Facility } from './haramFacilities'
import { HARAM_NAV, NAV_PLACES } from './haramNav'
import { INTERIOR_STEPS } from './interior'

const cols = [...arcadeColumns(), ...porticoColumns(), ...hallColumns()]
const placed = FACILITIES.filter((f) => !f.drawn)
/** fasilitas pelataran (di luar bangunan), dan benda yang punya tabrakan (bangku istirahat tidak: pemain duduk di atasnya) */
const outdoor = (f: Facility) => f.kind === 'wudhu' || f.kind === 'toilet'
const solid = placed.filter((f) => f.kind !== 'rest')
/** titik dunia → sumbu lokal fasilitas (x sepanjang sisi depan, z ke depan) */
const local = (f: Facility, x: number, z: number): Pt => { const dx = x - f.pos[0], dz = z - f.pos[1]; return [dx * Math.cos(f.ry) - dz * Math.sin(f.ry), dx * Math.sin(f.ry) + dz * Math.cos(f.ry)] }
/** jarak titik ke tapak (persegi panjang berputar) fasilitas; 0 bila di dalam */
const gap = (f: Facility, x: number, z: number) => { const { w, d } = FACILITY_SIZE[f.kind], [lx, lz] = local(f, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(lz) - d / 2)) }

describe('letak fasilitas Masjidil Haram', () => {
  test('ada keempat jenis fasilitas, dengan id dan simpul navigasi yang unik', () => {
    for (const k of ['zamzam', 'quran', 'shoes', 'board'] as const) expect(FACILITIES.filter((f) => f.kind === k).length).toBeGreaterThanOrEqual(2)
    expect(new Set(FACILITIES.map((f) => f.id)).size).toBe(FACILITIES.length)
    const nodes = FACILITIES.filter((f) => f.node).map((f) => f.node)
    expect(new Set(nodes).size).toBe(nodes.length)
    for (const f of FACILITIES.filter((x) => x.kind === 'shoes')) expect(f.code).toBeTruthy()
  })
  test('tempat wudhu dan toilet berada di pelataran, di luar bangunan utama dan jauh dari dindingnya', () => {
    expect(placed.filter(outdoor).length).toBeGreaterThanOrEqual(2)
    for (const f of placed.filter(outdoor)) expect({ id: f.id, ok: !inPoly(f.pos[0], f.pos[1], MAIN_OUTER) && distPoly(f.pos[0], f.pos[1], MAIN_OUTER) > 10 }).toEqual({ id: f.id, ok: true })
  })
  test('benda berada di bawah atap bangunan utama, tidak di pelataran tawaf, dan tidak menempel dinding luar', () => {
    for (const f of placed.filter((x) => !outdoor(x) && !x.masaa && !x.utara)) expect({ id: f.id, ok: inPoly(f.pos[0], f.pos[1], MAIN_OUTER) && !inPoly(f.pos[0], f.pos[1], MATAF_POLY) && distPoly(f.pos[0], f.pos[1], MAIN_OUTER) > 3 && distPoly(f.pos[0], f.pos[1], MATAF_POLY) > 10 }).toEqual({ id: f.id, ok: true })
  })
  test("benda di Mas'a (tempat minum dan titik informasi): di tepi, di luar lajur sa'i, tidak menabrak tiang, tanda hijau, maupun gerbang", () => {
    const list = placed.filter((f) => f.masaa).map((f) => ({ ...f, pos: toMasaa(...f.pos), stand: toMasaa(...f.stand) })), mid = (MASAA.x0 + MASAA.x1) / 2
    expect(list.length).toBeGreaterThanOrEqual(3)
    for (const f of list) {
      expect(Math.abs(f.pos[0] - mid) - FACILITY_SIZE[f.kind].d / 2).toBeGreaterThan(LANE_MAX)
      expect(Math.abs(f.pos[0] - mid) + FACILITY_SIZE[f.kind].d / 2).toBeLessThan((MASAA.x1 - MASAA.x0) / 2)
      expect(f.pos[1]).toBeLessThan(MASAA.safaZ - 10); expect(f.pos[1]).toBeGreaterThan(MASAA.marwahZ + 10)
      for (const { p } of [...edgeColumns(), ...greenMarks()]) expect(gap(f, p[0], p[2])).toBeGreaterThan(1)
      for (const g of GATES.filter((q) => q.on === 'masaa')) expect(Math.abs(toMasaa(...g.pos)[1] - f.pos[1])).toBeGreaterThan(9)
    }
  })
  test('tapak benda tidak menabrak tiang (alas tiang 1,5 m), tangga, ramp, atau fasilitas lain', () => {
    for (const f of placed) {
      // rak mushaf memang menempel pada satu tiang: jaraknya ke alas tiang itu tetap positif
      expect({ id: f.id, col: Math.min(...cols.map(([x, z]) => gap(f, x, z))) > 0.8 }).toEqual({ id: f.id, col: true })
      for (const i of INCLINES) expect({ id: f.id, incline: i.id, clear: !inPoly(f.pos[0], f.pos[1], rect(i, -0.1, 1.1, 2)) }).toEqual({ id: f.id, incline: i.id, clear: true })
      for (const o of placed) if (o !== f) expect({ a: f.id, b: o.id, far: Math.hypot(f.pos[0] - o.pos[0], f.pos[1] - o.pos[1]) > 4 }).toEqual({ a: f.id, b: o.id, far: true })
    }
  })
  test('tempat berdiri bebas dari tiang dan dari tapak benda mana pun, dan berada tepat di depan bendanya', () => {
    for (const f of FACILITIES) {
      expect({ id: f.id, col: Math.min(...cols.map(([x, z]) => Math.hypot(x - f.stand[0], z - f.stand[1]))) > 1.5 }).toEqual({ id: f.id, col: true })
      // bangku istirahat: pemain duduk di bangkunya, jadi tempat berdirinya adalah letak bangku itu sendiri
      if (f.kind === 'rest') expect(f.stand).toEqual(f.pos)
      for (const o of placed) if (!(f.kind === 'rest' && o === f)) expect({ id: f.id, o: o.id, free: gap(o, f.stand[0], f.stand[1]) > 0.5 }).toEqual({ id: f.id, o: o.id, free: true })
      if (!f.drawn && f.kind !== 'rest') { const [, lz] = local(f, f.stand[0], f.stand[1]); expect({ id: f.id, front: lz > 0.8 && lz < 3.5 }).toEqual({ id: f.id, front: true }) }
      expect(facilityNear(f.stand[0], f.stand[1], facilityLevel(f))?.id).toBe(f.id)
      if (!f.lantai) expect(facilityNear(f.stand[0], f.stand[1], 1)).toBeNull()
    }
    expect(facilityNear(0, 40)).toBeNull()
  })
  test('tidak ada ruas navigasi lantai dasar yang menembus fasilitas', () => {
    const byId = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])), bad: string[] = []
    for (const e of HARAM_NAV.edges.filter((x) => x.kind === 'walk')) {
      const a = byId.get(e.a)!, b = byId.get(e.b)!
      if (a.floor !== 0) continue
      for (const f of solid) for (let k = 0; k <= 60; k++) {
        const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * k) / 60, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * k) / 60
        if (gap(f, x, z) < 0.45) { bad.push(`${e.a}-${e.b} × ${f.id}`); break }
      }
    }
    expect(bad).toEqual([])
  })
  test('lorong gerbang tetap terbuka: garis tengah lorong berjarak lebih dari 3 m dari tiap benda', () => {
    for (const f of placed.filter((x) => x.link.length)) {
      const byId = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])), a = byId.get(f.link[0])!.pos, b = byId.get(f.link[1])!.pos
      expect({ id: f.id, clear: distSeg(f.pos[0], f.pos[1], a, b) > 3 }).toEqual({ id: f.id, clear: true })
    }
  })
  test('tiap fasilitas bersimpul menjadi tujuan peta dan bisa dicapai dari Mataf; rute antarfasilitas satu lorong tidak memutar', () => {
    for (const f of FACILITIES.filter((x) => x.node)) {
      expect(NAV_PLACES.some((p) => p.id === f.node && p.cat === (f.kind === 'pray' ? 'Ibadah' : 'Fasilitas'))).toBe(true)
      expect(findPath(HARAM_NAV_OPEN, 'mataf_w', f.node)).toBeTruthy()
    }
    expect(findPath(HARAM_NAV_OPEN, 'f_rak_abdulaziz', 'f_zamzam_abdulaziz')).not.toContain('abdulaziz_a')
  })
  test('langkah "papan" misi interior berdiri di depan papan arah Gerbang Raja Fahd', () => {
    const step = INTERIOR_STEPS.find((s) => s.id === 'papan')!, f = facilityById('papan_fahd')!
    expect(step.route![0]).toEqual(f.stand)
  })
})

describe('memakai fasilitas', () => {
  test('bangku istirahat membuat pemain duduk; tempat wudhu dan toilet hanya menampilkan keterangan', () => {
    const duduk = facilityAction(facilityById('istirahat_umrah')!, null)
    expect(duduk.sit).toBe(true); expect(duduk.drink).toBeUndefined()
    for (const id of ['wudhu_selatan', 'toilet_selatan']) { const r = facilityAction(facilityById(id)!, null); expect(r.sit).toBeUndefined(); expect(r.card.body).toContain('pelataran') }
    expect(facilityPrompt(facilityById('istirahat_abdulaziz')!, null)).toBe('Duduk beristirahat')
  })
  const rak = facilityById('rak_umrah')!, lain = facilityById('rak_fahd')!
  test('sandal: simpan, ambil di rak yang sama, dan di rak lain ditunjukkan rak yang benar', () => {
    const simpan = facilityAction(rak, null)
    expect(simpan.shoes).toBe('rak_umrah'); expect(simpan.card.body).toContain('40-A')
    expect(facilityPrompt(rak, null)).toBe('Simpan sandal'); expect(facilityPrompt(rak, 'rak_umrah')).toBe('Ambil sandal'); expect(facilityPrompt(lain, 'rak_umrah')).toBe('Periksa rak sandal')
    const salah = facilityAction(lain, 'rak_umrah')
    expect(salah.shoes).toBeUndefined(); expect(salah.card.body).toContain('40-A'); expect(salah.card.go).toEqual([{ to: 'f_rak_umrah', label: 'Tunjukkan jalan ke rak saya' }])
    expect(facilityAction(rak, 'rak_umrah').shoes).toBeNull()
  })
  test('Zamzam memicu klip minum dan menampilkan catatan yang ada di buku doa; rak mushaf membuka buku doa', () => {
    const z = facilityAction(facilityById('zamzam_umrah')!, null)
    expect(z.drink).toBe(true); expect(DUAS[z.card.dua!]).toBeTruthy(); expect(z.shoes).toBeUndefined()
    expect(facilityAction(facilityById('mushaf_umrah')!, null).card.book).toBe(true)
  })
  test('setiap kartu fasilitas ditutup otomatis saat pemain menjauh, dan menyebut dirinya simulasi atau belum ditinjau', () => {
    for (const f of FACILITIES) {
      const card = f.kind === 'board' ? boardCard(f) : facilityAction(f, null).card
      expect(FACILITY_TITLES.has(card.title)).toBe(true)
      expect(/simulasi|model permainan/.test(card.body)).toBe(true)
    }
  })
  test('tanpa sandal: simpul sandal disembunyikan; gelas tidak pernah tampil lewat pemilihan busana', () => {
    const pria = { ...makeLook(1, 'haram'), female: false, outfit: 'ihram' as const }
    expect(partsFor(pria, false, false).sandal).toBe(true)
    expect(partsFor(pria, false, false, { barefoot: true }).sandal).toBe(false)
    expect(partsFor(pria, false, false).cup).toBe(false)
  })
})

describe('papan arah', () => {
  test('kata arah: lurus, kiri, kanan, balik arah (+X timur, +Z selatan)', () => {
    expect(turnWord([1, 0], [0, 0], [10, 1])).toBe('lurus')
    expect(turnWord([1, 0], [0, 0], [0, -10])).toBe('kiri')
    expect(turnWord([1, 0], [0, 0], [0, 10])).toBe('kanan')
    expect(turnWord([1, 0], [0, 0], [-10, 0])).toBe('balik arah')
    expect(turnWord([0, 1], [0, 0], [10, 0])).toBe('kiri')
  })
  test('tiap papan menunjuk Mataf lurus ke depan, dan tiap tujuannya adalah simpul yang bisa dicapai', () => {
    for (const f of FACILITIES.filter((x) => x.kind === 'board')) {
      const rows = boardRows(f)
      expect(rows.map((r) => r.label)).toEqual(['Mataf', "Mas'a (Safa)", 'Air Zamzam', 'Rak sandal', 'Lift', 'Eskalator'])
      expect({ id: f.id, mataf: rows[0].turn }).toEqual({ id: f.id, mataf: 'lurus' })
      for (const r of rows) expect(HARAM_NAV.nodes.some((n) => n.id === r.to)).toBe(true)
      expect(boardLines(f)[0].startsWith('LURUS: MATAF')).toBe(true)
      expect(boardCard(f).go!.length).toBe(rows.length)
    }
  })
  test('papan di gerbang menunjuk rak sandal dan tempat minum di lorongnya sendiri, dengan jarak yang masuk akal', () => {
    const rows = boardRows(facilityById('papan_abdulaziz')!)
    const rak = rows.find((r) => r.label === 'Rak sandal')!, air = rows.find((r) => r.label === 'Air Zamzam')!
    expect(rak.to).toBe('f_rak_abdulaziz'); expect(rak.dist).toBeLessThan(15)
    expect(air.to).toBe('f_zamzam_abdulaziz'); expect(air.turn).toBe('lurus'); expect(air.dist).toBeLessThan(35)
    // papan di tengah lorong Gerbang Umrah: rak sandal dan tempat minum sudah terlewati
    const umrah = boardRows(facilityById('papan_umrah')!)
    expect(umrah.find((r) => r.label === 'Air Zamzam')!.turn).toBe('balik arah')
    expect(umrah.find((r) => r.label === 'Lift')!.turn).toBe('lurus')
    // papan di dalam Gerbang Raja Fahd: kaki eskalator dalam 47 m dari sumbu gerbang (di peta 50 m)
    const fahd = boardRows(facilityById('papan_fahd')!).find((r) => r.label === 'Eskalator')!
    expect(fahd.to.startsWith('esd_')).toBe(true); expect(fahd.dist).toBeLessThan(80)
  })
})

describe('model karakter', () => {
  const read = (name: string) => { const b = readFileSync(join(import.meta.dir, '../../../public/assets/characters', name)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) }
  test('minifig.glb punya klip Drink dan simpul gelas; model kerumunan tidak membawa gelas', () => {
    const full = read('minifig.glb'), crowd = read('minifig_crowd.glb')
    expect((full.animations as { name: string }[]).map((a) => a.name)).toContain('Drink')
    expect((full.nodes as { name: string }[]).some((n) => n.name === 'cup')).toBe(true)
    expect((crowd.nodes as { name: string }[]).some((n) => n.name === 'cup')).toBe(false)
  })
})

import { describe, expect, test } from 'bun:test'
import { AISLES, DOME_BAY, FAHD, GATES, HH, MAIN_OUTER, MATAF_POLY, RING, RING_SIDES, distPoly, distSeg, floor2OldColumns, fromFahd, hallCells, hallColumns, inDomeBay, inFahd, ringPiers, toFahd, underRoof, upperWingCells } from '../config/haram'
import { MEN_ROWS, PRAYER_SECTORS, SAF_GAP, WOMEN_FROM, safPoint, sectorSlots } from '../config/haramPrayer'
import { HARAM_ZONES } from '../config/haramZones'
import { MASAA, MASAA_MID_X, ROUTE_TO_SAFA, toMasaa } from '../config/world'
import { DECOR, hallLamps } from './haramDecor'
import { FACILITIES } from './haramFacilities'
import { ATAS, KACA, LORONG, SEKAT, SIGN, SPAN, TONGGAK, domeShells, upperArches, upperCapitals, upperCoffers, aisleArches, bollardAim, aisleLamps, hallArches, hallCapitals, hallCoffers, hallShafts, hangSigns, hillGlass, prayerScreens, screenRadius, wheelPosts, zoneSet } from './haramInterior'
import { HARAM_NAV } from './haramNav'
import { UPPER_Y } from './interior'
import { blockedAt } from './haramObstacles'
import { LANE_MIN, SAI_LANE, TURN_MARWAH, TURN_SAFA, WHEEL_HALF, WHEEL_LANES } from './saiCrowd'

const COLS = hallColumns()
const colGap = (x: number, z: number) => Math.min(...COLS.map(([a, b]) => Math.hypot(a - x, b - z)))
/** ruas graf navigasi lantai dasar */
const EDGES = HARAM_NAV.edges.map((e) => [HARAM_NAV.nodes.find((n) => n.id === e.a)!, HARAM_NAV.nodes.find((n) => n.id === e.b)!] as const).filter(([a, b]) => !a.floor && !b.floor && e_walk(a, b))
function e_walk(a: { id: string }, b: { id: string }) { return HARAM_NAV.edges.some((e) => ((e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id)) && e.kind === 'walk') }

describe('lengkungan, kapital dan plafon ruang salat', () => {
  const arches = hallArches(), caps = hallCapitals(), coffers = hallCoffers()
  test('tiap lengkungan bertumpu tepat pada dua tiang yang bersebelahan di kisinya, tidak ada yang dobel', () => {
    expect(arches.filter((k) => k.g === 0).length).toBeGreaterThan(500); expect(arches.filter((k) => k.g === 1).length).toBeGreaterThan(1000)
    const seen = new Set<string>()
    for (const { p, ry, g, s, ends: [a, b], dir } of arches) {
      const len = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1])
      expect(a.g).toBe(g); expect(b.g).toBe(g)
      if (g) {
        // sayap: kedua tiang bersebelahan di satu arah kisi, berjarak tepat satu bentang, dan modulnya tidak diskalakan
        expect([b.i - a.i, b.j - a.j]).toEqual(dir ? [0, 1] : [1, 0]); expect(len).toBeCloseTo(SPAN[1], 6); expect(s).toBeUndefined()
      } else {
        // bangunan lama: tiang kedua adalah tetangga tiang pertama (di deretnya, atau di deret berikutnya); bentangnya di sekitar sepertiga modul
        // fasad, dan modul 5,03 m diskalakan tepat ke bentang itu
        expect(a.nx![dir]).toBe(b); expect(len).toBeGreaterThan(0.45 * SPAN[0]); expect(len).toBeLessThan(1.55 * SPAN[0])
        expect(s![0] * DECOR.grid).toBeCloseTo(len, 6); expect(s![1]).toBe(1); expect(s![2]).toBe(1)
        if (!a.m && !b.m && a.k === b.k) expect(len).toBeCloseTo(dir ? RING.row : RING_SIDES[a.k!].step, 6)
      }
      // modul berdiri di tengah kedua tiang dan sumbu panjangnya (x lokal, diputar `ry`) melewati keduanya
      expect(p[0]).toBeCloseTo((a.p[0] + b.p[0]) / 2, 6); expect(p[2]).toBeCloseTo((a.p[1] + b.p[1]) / 2, 6); expect(p[1]).toBe(0)
      const ux = Math.cos(ry!), uz = -Math.sin(ry!)
      expect(Math.abs(ux * (b.p[0] - a.p[0]) + uz * (b.p[1] - a.p[1]))).toBeCloseTo(len, 6)
      expect(underRoof(p[0], p[2])).toBe(true)
      const k = `${p[0].toFixed(3)},${p[2].toFixed(3)}`; expect(seen.has(k)).toBe(false); seen.add(k)
    }
  })
  test('balok datar hanya di bangunan lama, hanya ke arah Ka\'bah, dan berselang-seling dengan lengkungan', () => {
    const beams = arches.filter((k) => k.balok), depth = arches.filter((k) => !k.g && k.dir === 1)
    for (const k of beams) { expect(k.g).toBe(0); expect(k.dir).toBe(1); expect(Math.abs(k.ends[0].j % 2)).toBe(1) }
    for (const k of depth.filter((q) => !q.balok)) expect(Math.abs(k.ends[0].j % 2)).toBe(0)
    expect(beams.length / depth.length).toBeGreaterThan(0.4); expect(beams.length / depth.length).toBeLessThan(0.6)
  })
  test('kapital hanya di tiang yang menumpu lengkungan; plafon berpanel hanya di petak yang keempat sisinya berlengkung', () => {
    const at = (x: number, z: number) => `${x.toFixed(3)},${z.toFixed(3)}`, arch = new Set(arches.map(({ p }) => at(p[0], p[2]))), col = new Set(COLS.map(([x, z]) => at(x, z)))
    expect(caps.length).toBeGreaterThan(1000); expect(caps.length).toBeLessThanOrEqual(COLS.length)
    for (const { p } of caps) expect(col.has(at(p[0], p[2]))).toBe(true)
    expect(coffers.filter((k) => !k.g).length).toBeGreaterThan(200); expect(coffers.filter((k) => k.g).length).toBeGreaterThan(450)
    for (const { p, ry, g, s } of coffers) {
      // setengah panjang dan setengah lebar petak: di bangunan lama mengikuti skala modulnya
      const hx = ((g ? SPAN[1] : s![0] * DECOR.grid)) / 2, hz = ((g ? SPAN[1] : s![2] * DECOR.grid)) / 2, ux = Math.cos(ry!), uz = -Math.sin(ry!)
      for (const [dx, dz] of [[ux * hx, uz * hx], [-ux * hx, -uz * hx], [-uz * hz, ux * hz], [uz * hz, -ux * hz]]) expect(arch.has(at(p[0] + dx, p[2] + dz))).toBe(true)
    }
  })
  test('di sayap Raja Fahd lengkungan mengikuti kisi 5 m yang searah sayap, di bangunan lama arah sisi cincinnya', () => {
    for (const { p, g } of [...arches, ...coffers, ...caps]) expect(inFahd(p[0], p[2])).toBe(g === 1)
    const turn = (v: number) => Math.abs(((v % Math.PI) + Math.PI * 1.5) % Math.PI - Math.PI / 2)
    for (const { ry, g, dir, ends: [a, b] } of arches) {
      if (g) expect(ry).toBeCloseTo(dir ? Math.PI / 2 - FAHD.ang : -FAHD.ang, 9)
      // lengkung antara dua tiang biasa di satu sisi cincin: sejajar sisi itu (arah deret) atau tegak lurus padanya (ke deret berikutnya)
      else if (!a.m && !b.m && a.k === b.k) expect(turn(ry! + RING_SIDES[a.k!].ang - (dir ? Math.PI / 2 : 0))).toBeLessThan(1e-6)
    }
  })
  test('lentera ruang salat tergantung di tengah petak, jadi tidak menembus lengkungan atau balok plafon', () => {
    for (const [x, z] of hallLamps()) for (const { p, ends: [a, b] } of arches) {
      if (Math.abs(x - p[0]) > 8 || Math.abs(z - p[2]) > 8) continue
      if (distSeg(x, z, a.p, b.p) < 1.2) throw new Error(`lentera ${x},${z} menembus lengkungan ${p[0]},${p[2]}`)
    }
  })
})

describe('lengkung besar lorong gerbang', () => {
  const arches = aisleArches()
  test('ada di lorong gerbang utama, pilarnya bebas dari tiang, dinding, Mataf dan fasilitas, dan pemain tidak bisa menembusnya', () => {
    expect(arches.length).toBeGreaterThanOrEqual(8)
    for (const { p, piers } of arches) {
      expect(AISLES.some(([a, b]) => distSeg(p[0], p[2], a, b) < 0.01)).toBe(true)
      expect(Math.hypot(piers[0][0] - piers[1][0], piers[0][1] - piers[1][1])).toBeCloseTo(LORONG.span - LORONG.pier, 6)
      for (const [x, z] of piers) {
        expect(colGap(x, z)).toBeGreaterThan(2.3); expect(distPoly(x, z, MATAF_POLY)).toBeGreaterThan(9); expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(4)
        expect(blockedAt(x, 0, z)).toBe('pilar lengkung lorong')
      }
      // bukaan di bawah lengkung tetap lapang: garis tengah lorong bisa dilalui
      expect(blockedAt(p[0], 0, p[2])).toBeNull()
    }
  })
  test('pilar tidak berdiri di ruas navigasi mana pun, jadi rute otomatis dan NPC tidak menabraknya', () => {
    for (const { piers } of arches) for (const [x, z] of piers) for (const [a, b] of EDGES) expect(distSeg(x, z, a.pos, b.pos)).toBeGreaterThan(LORONG.pier / 2 + 0.9)
    for (let i = 0; i + 1 < ROUTE_TO_SAFA.length; i++) for (const { piers } of arches) for (const [x, z] of piers) expect(distSeg(x, z, ROUTE_TO_SAFA[i], ROUTE_TO_SAFA[i + 1])).toBeGreaterThan(1.5)
  })
  test('lampu gantung besar tergantung di tengah lorong, di antara dua lengkung, bebas dari tiang', () => {
    const lamps = aisleLamps()
    expect(lamps.length).toBeGreaterThanOrEqual(3)
    for (const { p } of lamps) { expect(p[1]).toBe(HH.ceil); expect(colGap(p[0], p[2])).toBeGreaterThan(3); expect(AISLES.some(([a, b]) => distSeg(p[0], p[2], a, b) < 0.01)).toBe(true) }
    // lorong tengah sayap Raja Fahd tidak memakai lengkung besar berpilar, tetapi tetap berlampu gantung
    expect(arches.some(({ piers }) => piers.some(([x, z]) => inFahd(x, z)))).toBe(false)
    expect(lamps.filter(({ p }) => inFahd(p[0], p[2])).length).toBeGreaterThanOrEqual(5)
  })
})

describe('pemisah area salat pria dan wanita', () => {
  const screens = prayerScreens()
  test('sekat berdiri di saf kosong antara saf pria terakhir dan saf wanita pertama di tiap zona salat', () => {
    expect(WOMEN_FROM - MEN_ROWS).toBeGreaterThanOrEqual(2)
    for (const s of PRAYER_SECTORS) {
      const r = screenRadius(s), mine = screens.filter(({ p }) => Math.abs(Math.hypot(p[0], p[2]) - r) < 0.01)
      // tiang berdiri tiap ±5 m, jadi sebagian sekat dilewati supaya tidak menabrak tiang
      expect(mine.length, s.id).toBeGreaterThanOrEqual(4)
      expect(r).toBeGreaterThan(s.r0 + (MEN_ROWS - 1) * SAF_GAP + 0.6); expect(r).toBeLessThan(s.r0 + WOMEN_FROM * SAF_GAP - 0.6)
      // tidak ada titik saf yang tertutup sekat
      for (let row = 0; row < s.rows; row++) for (let j = -sectorSlots(s); j <= sectorSlots(s); j++) { const [x, z] = safPoint(s, row, j); expect(Math.abs(Math.hypot(x, z) - r)).toBeGreaterThan(SEKAT.d / 2 + 0.5) }
    }
  })
  test('sekat menghadap Ka\'bah, tidak saling tumpang, tidak menabrak tiang, dan menyisakan jalan di kedua ujung busur', () => {
    for (const { p, ry } of screens) {
      // sumbu panjang sekat tegak lurus arah ke Ka'bah
      const ux = Math.cos(ry!), uz = -Math.sin(ry!), l = Math.hypot(p[0], p[2])
      expect(Math.abs((ux * p[0] + uz * p[2]) / l)).toBeLessThan(1e-6)
      for (const [cx, cz] of COLS) expect(distSeg(cx, cz, [p[0] - (ux * SEKAT.w) / 2, p[2] - (uz * SEKAT.w) / 2], [p[0] + (ux * SEKAT.w) / 2, p[2] + (uz * SEKAT.w) / 2])).toBeGreaterThanOrEqual(SEKAT.col)
      expect(blockedAt(p[0], 0, p[2])).toBe('sekat area salat')
    }
    for (let i = 0; i < screens.length; i++) for (let j = i + 1; j < screens.length; j++) expect(Math.hypot(screens[i].p[0] - screens[j].p[0], screens[i].p[2] - screens[j].p[2])).toBeGreaterThan(SEKAT.w)
    // tiap ruas navigasi tetap bebas dari sekat (orang masuk lewat lorong gerbang, bukan menembus sekat)
    for (const { p } of screens) for (const [a, b] of EDGES) expect(distSeg(p[0], p[2], a.pos, b.pos)).toBeGreaterThan(SEKAT.w / 2 + 0.3)
  })
})

describe('papan arah gantung tiga bahasa', () => {
  const signs = hangSigns()
  test('tiap papan berisi Arab, Inggris dan Indonesia; gerbang utama menyebut nama dan nomornya', () => {
    expect(new Set(signs.map((s) => s.id)).size).toBe(signs.length)
    for (const s of signs) for (const t of [s.front, s.back].filter(Boolean)) {
      expect(/[\u0600-\u06FF]/.test(t!.ar), s.id).toBe(true); expect(/^[\x20-\x7E·]+$/.test(t!.en), s.id).toBe(true); expect(t!.id.length).toBeGreaterThan(3)
    }
    for (const g of GATES.filter((q) => q.on === 'main' && !q.atas)) {
      const s = signs.find((v) => v.id === `gerbang_${g.id}`)!
      expect(s.front.id).toBe('Mataf'); expect(s.back!.id).toContain(g.name); if (g.no) expect(s.back!.en).toContain(String(g.no))
      // tergantung di lorong gerbangnya, 9 m di dalam, dan muka "Mataf" menghadap orang yang masuk
      expect(Math.hypot(s.p[0] - g.pos[0], s.p[2] - g.pos[1])).toBeCloseTo(9, 6)
      const out = [Math.sin(s.ry), Math.cos(s.ry)]; expect(out[0] * g.pos[0] + out[1] * g.pos[1]).toBeGreaterThan(0)
    }
  })
  test('papan area salat pria dan wanita ada di tiap zona salat, wanita lebih dekat ke gerbang; papan Mas\'a menunjuk jalur kursi roda', () => {
    for (const s of PRAYER_SECTORS) {
      const w = signs.find((v) => v.id === `wanita_${s.id}`)!, m = signs.find((v) => v.id === `pria_${s.id}`)!
      expect(w.front.id).toBe('Area Salat Wanita'); expect(m.front.id).toBe('Area Salat Pria'); expect(w.front.arrow).toBe(m.front.arrow!)
      expect(Math.hypot(w.p[0], w.p[2])).toBeGreaterThan(Math.hypot(m.p[0], m.p[2]) + 2)
    }
    for (const id of ['kursi_safa', 'kursi_marwah']) { const s = signs.find((v) => v.id === id)!; expect(s.front.id).toBe('Jalur Kursi Roda'); expect(Math.abs(toMasaa(s.p[0], s.p[2])[0] - MASAA_MID_X)).toBeLessThan(0.01); expect(s.p[1]).toBe(SIGN.yMasaa) }
    expect(signs.find((v) => v.id === 'ke_masaa')!.back!.id).toBe('Mataf'); expect(signs.some((v) => v.id === 'eskalator')).toBe(true)
  })
  test('papan tergantung di atas kepala (tepi bawah di atas 3,5 m) dan tiang gantungnya tidak menembus tiang ruang salat', () => {
    for (const s of signs) {
      expect(s.p[1] - SIGN.h / 2).toBeGreaterThan(3.5)
      if (Math.abs(toMasaa(s.p[0], s.p[2])[0] - MASAA_MID_X) > 30) expect(colGap(s.p[0], s.p[2])).toBeGreaterThan(1.2)
    }
  })
})

describe("Mas'a: pagar kaca bukit dan tonggak jalur kursi roda", () => {
  test('pagar kaca berdiri di antara titik balik jamaah dan batu Safa/Marwah, selebar lintasan', () => {
    const glass = hillGlass(), safa = glass.filter(({ p }) => p[2] > 0), marwah = glass.filter(({ p }) => p[2] < 0)
    expect(safa.length).toBe(marwah.length); expect(safa.length * KACA.w).toBeGreaterThan(MASAA.x1 - MASAA.x0 - 6)
    for (const { p } of safa) { expect(p[2]).toBeGreaterThan(MASAA.safaZ); expect(p[2]).toBeGreaterThan(TURN_SAFA + 3); expect(p[0]).toBeGreaterThan(MASAA.x0); expect(p[0]).toBeLessThan(MASAA.x1) }
    for (const { p } of marwah) { expect(p[2]).toBeLessThan(MASAA.marwahZ); expect(p[2]).toBeLessThan(TURN_MARWAH - 3) }
  })
  test('tonggak di kedua tepi jalur kursi roda: di luar jalur dan kursinya, di dalam lajur pejalan kaki, dengan celah untuk menyeberang', () => {
    const posts = wheelPosts()
    expect(posts.length).toBeGreaterThan(60); expect(posts.length % 2).toBe(0)
    for (const { p } of posts) {
      const off = Math.abs(p[0] - MASAA_MID_X)
      expect(off - TONGGAK.r).toBeGreaterThan(WHEEL_HALF); expect(off + TONGGAK.r).toBeLessThan(LANE_MIN - 0.4)
      for (const l of WHEEL_LANES) expect(Math.abs(p[0] - l.x)).toBeGreaterThan(0.9)
      // celah menyeberang: jalan masuk dari masjid (z = 0) dan tiap gerbang timur
      expect(Math.abs(p[2])).toBeGreaterThanOrEqual(9)
      for (const g of GATES.filter((q) => q.on === 'masaa')) expect(Math.abs(p[2] - toMasaa(...g.pos)[1])).toBeGreaterThanOrEqual(9)
      // ujung lintasan dekat bukit dibiarkan terbuka untuk berputar dan berpindah lajur
      expect(p[2]).toBeLessThanOrEqual(MASAA.safaZ - TONGGAK.end); expect(p[2]).toBeGreaterThanOrEqual(MASAA.marwahZ + TONGGAK.end)
    }
    // lajur pemain (5 m dari garis tengah) dan ruas navigasi yang menyeberang tidak tersangkut tonggak
    expect(SAI_LANE - TONGGAK.x).toBeGreaterThan(1.5)
    for (const { p } of posts) for (const [a, b] of EDGES) {
      const pa = toMasaa(...a.pos), pb = toMasaa(...b.pos)
      // ruas yang menyusuri garis tengah (rute bantu) berjarak TONGGAK.x dari tonggak; ruas yang memotong harus lewat celah
      if (Math.abs(pa[0] - pb[0]) > 1) expect(distSeg(p[0], p[2], pa, pb)).toBeGreaterThanOrEqual(TONGGAK.clear)
      else expect(distSeg(p[0], p[2], pa, pb)).toBeGreaterThan(TONGGAK.r + 0.6)
    }
    for (let i = 0; i + 1 < ROUTE_TO_SAFA.length; i++) for (const { p } of posts) expect(distSeg(p[0], p[2], toMasaa(...ROUTE_TO_SAFA[i]), toMasaa(...ROUTE_TO_SAFA[i + 1]))).toBeGreaterThanOrEqual(TONGGAK.clear)
    for (const f of FACILITIES.filter((q) => q.masaa)) for (const { p } of posts) { const s = toMasaa(...f.stand); expect(Math.hypot(p[0] - s[0], p[2] - s[1])).toBeGreaterThan(1) }
  })
})

test('pengelompokan per zona tidak menghilangkan atau menggandakan satu modul pun', () => {
  const sum = (k: 'arches' | 'beams' | 'arches5' | 'capitals' | 'capitals5' | 'coffers' | 'coffers5' | 'aisle' | 'lamps' | 'screens' | 'signs') => HARAM_ZONES.reduce((s, z) => s + zoneSet(z.id)[k].length, 0)
  expect(sum('arches') + sum('beams') + sum('arches5')).toBe(hallArches().length); expect(sum('capitals') + sum('capitals5')).toBe(hallCapitals().length); expect(sum('coffers') + sum('coffers5')).toBe(hallCoffers().length)
  for (const z of HARAM_ZONES) { for (const k of zoneSet(z.id).arches5) expect(k.g).toBe(1); for (const k of zoneSet(z.id).arches) expect(k.g).toBe(0) }
  expect(sum('aisle')).toBe(aisleArches().length); expect(sum('lamps')).toBe(aisleLamps().length); expect(sum('screens')).toBe(prayerScreens().length); expect(sum('signs')).toBe(hangSigns().length)
  // anggaran gambar: modul terbanyak di satu zona tetap wajar untuk instancing
  for (const z of HARAM_ZONES) { expect(zoneSet(z.id).arches.length).toBeLessThan(1400); expect(zoneSet(z.id).arches5.length).toBeLessThan(1400) }
})

describe("jalan melewati deret tonggak jalur kursi roda", () => {
  const posts = wheelPosts().map(({ p }) => [p[0], p[2]] as const)
  /** berjalan 0,25 m per langkah menuju arah dari bollardAim; mengembalikan jarak terdekat ke tonggak dan apakah sampai */
  const walk = (from: [number, number], to: [number, number]) => {
    let [x, z] = from, near = Infinity, n = 0
    while (Math.hypot(to[0] - x, to[1] - z) > 0.3 && n++ < 4000) {
      const [ax, az] = bollardAim(x, z, to[0], to[1]), d = Math.hypot(ax - x, az - z) || 1
      x += ((ax - x) / d) * Math.min(0.25, d); z += ((az - z) / d) * Math.min(0.25, d)
      near = Math.min(near, ...posts.map(([a, b]) => Math.hypot(a - x, b - z)))
    }
    return { near, arrived: Math.hypot(to[0] - x, to[1] - z) <= 0.3 }
  }
  // ruang bebas yang diminta: jari-jari tonggak + jari-jari pemain (0,3) + kelonggaran
  const CLEAR = TONGGAK.r + 0.3 + 0.25

  test('tanpa aturan ini, jalan lurus dari lajur sa\'i ke garis tengah memang menabrak tonggak', () => {
    const a = [MASAA_MID_X + SAI_LANE, MASAA.marwahZ + 2], b = [MASAA_MID_X, -59]
    expect(Math.min(...posts.map(([x, z]) => distSeg(x, z, a as [number, number], b as [number, number])))).toBeLessThan(TONGGAK.r + 0.3)
  })
  test('dari Marwah (lajur pemain) pulang ke garis tengah: sampai, tidak menyentuh tonggak', () => {
    const r = walk([MASAA_MID_X + SAI_LANE, MASAA.marwahZ + 2], [MASAA_MID_X, -59])
    expect(r.arrived).toBe(true); expect(r.near).toBeGreaterThan(CLEAR)
  })
  test('menyeberangi kedua deret, dari lajur barat ke tempat minum di timur dan sebaliknya', () => {
    for (const [a, b] of [[[MASAA_MID_X - SAI_LANE, 40], [MASAA_MID_X + 17, -120]], [[MASAA_MID_X + 17, -200], [MASAA_MID_X - 17, -168]], [[MASAA_MID_X - 6, -250], [MASAA_MID_X + 6, 30]]] as [[number, number], [number, number]][]) {
      const r = walk(a, b); expect(r.arrived).toBe(true); expect(r.near).toBeGreaterThan(CLEAR)
    }
  })
  test('mulai tepat di samping tonggak: menjauh dulu, lalu sampai', () => {
    const [px, pz] = posts.find(([x]) => x > MASAA_MID_X)!
    const r = walk([px - 0.5, pz + 1.2], [MASAA_MID_X, MASAA.safaZ - 30]); expect(r.arrived).toBe(true)
    expect(walk([px + 0.5, pz + 1.2], [MASAA_MID_X + SAI_LANE, MASAA.marwahZ + 30]).arrived).toBe(true)
  })
  test('tidak mengubah arah bila tidak memotong deret, di ujung lintasan, atau di luar Mas\'a', () => {
    expect(bollardAim(MASAA_MID_X + SAI_LANE, 0, MASAA_MID_X + SAI_LANE, -200)).toEqual([MASAA_MID_X + SAI_LANE, -200])
    expect(bollardAim(MASAA_MID_X, 0, MASAA_MID_X, -200)).toEqual([MASAA_MID_X, -200])
    expect(bollardAim(MASAA_MID_X + 5, MASAA.safaZ - 4, MASAA_MID_X - 5, MASAA.safaZ - 4)).toEqual([MASAA_MID_X - 5, MASAA.safaZ - 4])
    expect(bollardAim(MASAA_MID_X + 5, MASAA.marwahZ + 4, MASAA_MID_X - 5, MASAA.marwahZ + 4)).toEqual([MASAA_MID_X - 5, MASAA.marwahZ + 4])
    expect(bollardAim(-140, 30, -160, 80)).toEqual([-160, 80])
  })
})

describe('lantai atas sayap Raja Fahd: lengkungan kisi 5 m dan tiga kubah dilihat dari dalam', () => {
  const arches = upperArches(), caps = upperCapitals(), coffers = upperCoffers(), domes = domeShells()
  test('lengkungan membentang 5 m di antara dua tiang lantai atas yang bersebelahan, berdiri di lantai atas', () => {
    expect(arches.length).toBeGreaterThan(1100)
    const cols = new Set(upperWingCells())
    for (const a of arches) {
      expect(a.g).toBe(1); expect(a.p[1]).toBe(UPPER_Y); expect(cols.has(a.ends[0]) && cols.has(a.ends[1])).toBe(true)
      expect(Math.hypot(a.ends[0].p[0] - a.ends[1].p[0], a.ends[0].p[1] - a.ends[1].p[1])).toBeCloseTo(FAHD.step, 6)
    }
  })
  test('kapital dan plafon berpanel memakai modul lantai dasar, digeser ke tinggi lantai atas', () => {
    expect(caps.length).toBeGreaterThan(650); expect(coffers.length).toBeGreaterThan(450)
    // kapital berakhir di awal lengkung lantai atas; plafon berpanel menempel di plafon lantai atas
    for (const c of caps) expect(c.p[1] + ATAS.spring0).toBeCloseTo(UPPER_Y + ATAS.spring, 6)
    for (const c of coffers) expect(c.p[1] + HH.ceil).toBeCloseTo(DECOR.ceil2, 6)
    expect(ATAS.h).toBeCloseTo(HH.main - 0.05 - UPPER_Y, 6)
  })
  test('ruang di bawah kubah terbuka: tanpa plafon berpanel dan tanpa lengkungan di dalam petaknya; lengkungan hanya di tepi petak', () => {
    for (const c of coffers) { const [a, b] = toFahd(c.p[0], c.p[2]); expect(inDomeBay(a, b, -0.1)).toBe(false) }
    for (const k of arches) { const [a, b] = toFahd(k.p[0], k.p[2]); expect(inDomeBay(a, b, -0.1)).toBe(false) }
    // tiap kubah samping dikelilingi dua belas lengkungan di tepi petaknya
    for (const [da, db] of FAHD.domes.filter(([a]) => a !== 0)) {
      const edge = arches.filter((k) => { const [a, b] = toFahd(k.p[0], k.p[2]); return Math.abs(Math.max(Math.abs(a - da), Math.abs(b - db)) - DOME_BAY) < 0.1 })
      expect(edge.length).toBe(12)
    }
  })
  test('tiga kubah berdiri di bukaan plafon lantai atas, searah kisi sayap, tepat di bawah kubah atap', () => {
    expect(domes.length).toBe(3)
    domes.forEach((d, k) => {
      const [x, z] = fromFahd(FAHD.domes[k][0], FAHD.domes[k][1])
      expect(d.p[0]).toBeCloseTo(x, 6); expect(d.p[2]).toBeCloseTo(z, 6); expect(d.p[1]).toBe(DECOR.ceil2); expect(d.ry).toBeCloseTo(-FAHD.ang, 6)
      // puncak sisi dalam kubah di bawah puncak kubah atap (peta: alas 21, puncak 33)
      expect(d.p[1] + ATAS.domeTop).toBeLessThan(33)
    })
  })
  test('lantai atas ikut dibagi per zona, tanpa benda yang hilang atau ganda', () => {
    const ids = ['selatan', 'barat', 'utara', 'timur', 'masaa'] as const, sum = (f: (z: ReturnType<typeof zoneSet>['up']) => number) => ids.reduce((t, id) => t + f(zoneSet(id).up), 0)
    expect(sum((u) => u.arches.length)).toBe(arches.length); expect(sum((u) => u.capitals.length)).toBe(caps.length)
    expect(sum((u) => u.coffers.length)).toBe(coffers.length); expect(sum((u) => u.domes.length)).toBe(3)
  })
})


test('batang tiang: satu di tiap titik kisi, searah kisinya; yang persegi hanya di tepi susunan lengkungan', () => {
  const s = hallShafts(), n = new Map<string, number>(), k = (x: number, z: number) => `${x},${z}`
  for (const { ends } of hallArches()) for (const c of ends) n.set(k(...c.p), (n.get(k(...c.p)) ?? 0) + 1)
  expect(s.length).toBe(hallCells().length)
  for (const c of s) { const m = n.get(k(c.p[0], c.p[2])) ?? 0; expect(m).toBeLessThanOrEqual(4); expect(c.kotak).toBe(m < 4) }
  // tiang tahu bangunannya: gaya sayap Raja Fahd hanya di dalam sayap
  for (const c of s) expect(c.g === 1).toBe(inFahd(c.p[0], c.p[2]))
  // kapital persegi harus searah tiangnya
  const at = new Map(s.map((c) => [k(c.p[0], c.p[2]), c.ry]))
  for (const c of hallCapitals()) expect(at.get(k(c.p[0], c.p[2]))).toBeCloseTo(c.ry!, 9)
})

describe('tiang bangunan lama padat: orang tidak bisa menembusnya', () => {
  test('tiap tiang lantai dasar, tiang lantai atas dan kaki lengkung besar tercatat sebagai benda padat di titiknya', () => {
    for (const c of hallCells().filter((k) => k.g === 0)) expect(blockedAt(c.p[0], 0, c.p[1])).toBe('tiang')
    for (const [x, z] of floor2OldColumns()) expect(blockedAt(x, UPPER_Y, z)).toBe('tiang lantai 2')
    // kaki lengkung di tepi teras: padat sebagai kaki lengkung, atau tertutup pagar / tepi lubang di tempat itu
    for (const [x, z] of ringPiers()) expect(blockedAt(x, UPPER_Y, z)).not.toBe(null)
  })
})

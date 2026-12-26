import { describe, expect, test } from 'bun:test'
import { AISLES, FAHD_HALL, MAIN_OUTER, MATAF_POLY, RING, RING_OUTER, RING_SIDES, distPoly, distSeg, floor2OldColumns, hallCells, inFahd, inMainHall, nearDown, ringDepth, ringMitre, ringPiers, ringSide, underRoof, upperOldCells } from './haram'

/** selisih dua arah garis (tanpa memandang ujung mana awalnya), dalam derajat */
const off = (a: number, b: number) => { const d = Math.abs(((a - b) % 180 + 180) % 180); return Math.min(d, 180 - d) }
const deg = (rad: number) => (rad * 180) / Math.PI

describe('cincin bangunan lama (perluasan Saudi pertama): arah sisi dan modul fasad dari peta', () => {
  test('empat belas sisi: delapan sisi panjang berarah dua sistem siku yang berputar 45°, sisi timur sejajar Mas\'a, dan pemotong sudut di antaranya', () => {
    expect(RING_SIDES.length).toBe(14)
    const A = 56.7, B = 11.7
    // sistem A (56,7° dan 146,7°), sistem B (11,7° dan 101,7°): diukur dari garis bangunan OSM
    for (const k of [2, 8]) expect(off(deg(RING_SIDES[k].ang), A + 90)).toBeLessThan(1)
    for (const k of [5, 12]) expect(off(deg(RING_SIDES[k].ang), A)).toBeLessThan(1)
    for (const k of [4, 10]) expect(off(deg(RING_SIDES[k].ang), B)).toBeLessThan(1)
    expect(off(deg(RING_SIDES[0].ang), B + 90)).toBeLessThan(1)
    expect(off(A, B)).toBeCloseTo(45, 0)
    // sisi timur (yang menghadap Mas'a) dan sisi tenggaranya tidak ikut kedua sistem itu
    expect(off(deg(RING_SIDES[6].ang), 83.2)).toBeLessThan(1); expect(off(deg(RING_SIDES[7].ang), 105.5)).toBeLessThan(1)
    // pemotong sudut: di tengah antara dua sisi tetangganya (±22,5°)
    for (const k of [1, 3, 9, 11, 13]) {
      const p = RING_SIDES[(k + 13) % 14], n = RING_SIDES[(k + 1) % 14]
      expect(off(deg(RING_SIDES[k].ang), deg(p.ang))).toBeGreaterThan(19); expect(off(deg(RING_SIDES[k].ang), deg(p.ang))).toBeLessThan(26)
      expect(off(deg(RING_SIDES[k].ang), deg(n.ang))).toBeGreaterThan(19); expect(off(deg(RING_SIDES[k].ang), deg(n.ang))).toBeLessThan(26)
    }
  })
  test('panjang tiap sisi kelipatan modul fasad ±15 m: 1, 2, 3, 5 dan 6 modul, 38 modul seluruhnya', () => {
    expect(RING_SIDES.map((s) => s.bays)).toEqual([3, 1, 5, 1, 3, 2, 6, 3, 3, 1, 3, 1, 5, 1])
    expect(RING_SIDES.reduce((t, s) => t + s.bays, 0)).toBe(38)
    for (const s of RING_SIDES) {
      // lebar satu modul di tiap sisi paling jauh 0,75 m dari 15,1 m; jarak tiang sepanjang sisi adalah sepertiganya
      expect(Math.abs(s.len / s.bays - RING.module)).toBeLessThan(0.75); expect(s.step).toBeCloseTo(s.len / s.bays / 3, 9)
      // arah keluar tegak lurus sisi dan menjauh dari Ka'bah
      expect(s.u[0] * s.n[0] + s.u[1] * s.n[1]).toBeCloseTo(0, 9); expect(s.n[0] * (s.a[0] + s.b[0]) + s.n[1] * (s.a[1] + s.b[1])).toBeGreaterThan(0)
    }
    // foto 2010: jarak tiang ±4,7 m dengan galat ±10%
    expect(RING.row).toBeCloseTo(RING.module / 3, 9); expect(Math.abs(RING.row / 4.7 - 1)).toBeLessThan(0.1)
  })
  test('kaki lengkung besar lantai atas: satu per modul, tiap titik sudut cincin ditumpu satu kaki, berjarak sama di sepanjang sisinya', () => {
    const piers = ringPiers()
    expect(piers.length).toBe(38)
    for (const v of RING_OUTER) expect(piers.some((p) => Math.hypot(p[0] - v[0], p[1] - v[1]) < 1e-9)).toBe(true)
    for (const s of RING_SIDES) {
      const mine = piers.filter((p) => distSeg(p[0], p[1], s.a, s.b) < 1e-6 && Math.hypot(p[0] - s.b[0], p[1] - s.b[1]) > 1e-6)
      expect(mine.length).toBe(s.bays)
      mine.map((p) => Math.hypot(p[0] - s.a[0], p[1] - s.a[1])).sort((a, b) => a - b).forEach((d, m) => expect(d).toBeCloseTo((m * s.len) / s.bays, 6))
    }
  })
})

describe('tata tiang bangunan lama: deret sejajar tiap sisi cincin', () => {
  const old = hallCells().filter((c) => c.g === 0), reg = old.filter((c) => !c.m), mit = old.filter((c) => c.m)
  test('jumlahnya wajar dan tidak ada dua tiang yang terlalu rapat', () => {
    expect(old.length).toBeGreaterThan(1500); expect(old.length).toBeLessThan(1800); expect(mit.length).toBeGreaterThan(120)
    for (let a = 0; a < old.length; a++) for (let b = a + 1; b < old.length; b++) {
      if (Math.abs(old[a].p[0] - old[b].p[0]) < 4 && Math.abs(old[a].p[1] - old[b].p[1]) < 4) expect(Math.hypot(old[a].p[0] - old[b].p[0], old[a].p[1] - old[b].p[1])).toBeGreaterThan(2.4)
    }
  })
  test('tiang biasa: berdiri di deret ke-j sejajar sisinya (jarak j·row dari garis sisi), tiap sepertiga modul dihitung dari titik sudut sisi', () => {
    for (const c of reg) {
      const s = RING_SIDES[c.k!], al = (c.p[0] - s.a[0]) * s.u[0] + (c.p[1] - s.a[1]) * s.u[1]
      expect(ringDepth(s.k, c.p[0], c.p[1])).toBeCloseTo(c.j * RING.row, 6); expect(al).toBeCloseTo(c.i * s.step, 6)
      // tiang itu memang di wilayah sisinya (batas wilayah = garis bagi sudut); deret di garis sisi sendiri berdiri tepat di garis cincin
      if (c.j) expect(ringSide(c.p[0], c.p[1])).toBe(s.k)
      else { expect(distPoly(c.p[0], c.p[1], RING_OUTER)).toBeLessThan(1e-6); expect(c.i).toBeGreaterThanOrEqual(0); expect(c.i).toBeLessThan(RING.n * s.bays) }
    }
    // deret di garis cincin lantai dasar memuat tiang di bawah tiap kaki lengkung lantai atas, kecuali yang jatuh di lorong, di tepi Mataf atau di tempat sarana
    const feet = ringPiers().filter(([x, z]) => reg.some((c) => !c.j && Math.hypot(c.p[0] - x, c.p[1] - z) < 1e-6))
    expect(feet.length).toBeGreaterThan(12)
  })
  test('tiang sudut: tepat di garis bagi dua sisi, sama jauhnya dari kedua garis sisi; deret kedua sisi bertemu di sana', () => {
    for (const c of mit) {
      const k = c.k!, n = (k + 1) % RING_SIDES.length, m = ringMitre(k, c.j)
      expect(c.p[0]).toBeCloseTo(m[0], 9); expect(c.p[1]).toBeCloseTo(m[1], 9); expect(c.j).not.toBe(0)
      expect(ringDepth(k, c.p[0], c.p[1])).toBeCloseTo(c.j * RING.row, 6); expect(ringDepth(n, c.p[0], c.p[1])).toBeCloseTo(c.j * RING.row, 6)
    }
  })
  test('aturan lama tetap berlaku: di bawah atap, di luar sayap Raja Fahd, tidak di lorong gerbang, tidak di tepi Mataf dan tidak menempel dinding luar', () => {
    for (const c of old) {
      const [x, z] = c.p
      expect(underRoof(x, z)).toBe(true); expect(inFahd(x, z)).toBe(false); expect(distPoly(x, z, FAHD_HALL)).toBeGreaterThanOrEqual(3)
      expect(distPoly(x, z, MATAF_POLY)).toBeGreaterThanOrEqual(4.5); expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThanOrEqual(3.5)
      for (const [a, b] of AISLES) expect(distSeg(x, z, a, b)).toBeGreaterThanOrEqual(5)
    }
  })
  test('tetangga tiap tiang: berikutnya di deret yang sama dan di deret berikutnya, pada jarak sekitar sepertiga modul', () => {
    const here = new Set(old)
    let row = 0, depth = 0
    for (const c of old) {
      const [e, s2] = c.nx ?? []
      if (e) { row++; expect(here.has(e)).toBe(true); expect(e.j).toBe(c.j); const d = Math.hypot(e.p[0] - c.p[0], e.p[1] - c.p[1]); expect(d).toBeGreaterThan(2.4); expect(d).toBeLessThan(1.55 * RING.row) }
      if (s2) { depth++; expect(here.has(s2)).toBe(true); expect(s2.j).toBe(c.j + 1); const d = Math.hypot(s2.p[0] - c.p[0], s2.p[1] - c.p[1]); expect(d).toBeGreaterThan(2.4); expect(d).toBeLessThan(1.55 * RING.row) }
      // tiang sudut diteruskan ke tiang sudut deret berikutnya, di garis bagi yang sama
      if (c.m && s2) { expect(s2.m).toBe(true); expect(s2.k).toBe(c.k) }
    }
    expect(row).toBeGreaterThan(1300); expect(depth).toBeGreaterThan(1300)
  })
})

describe('tiang lantai atas bangunan lama', () => {
  test('menerus dari tiang lantai dasar, hanya di garis modul fasad (tiap ±15 m), di ruang salat lantai atas', () => {
    const up = upperOldCells(), ground = new Set(hallCells().map((c) => String(c.p)))
    expect(up.length).toBeGreaterThan(120); expect(up.length).toBeLessThan(220); expect(floor2OldColumns().length).toBe(up.length)
    for (const c of up) {
      expect(ground.has(String(c.p)) || nearDown(...c.p)).toBe(true); expect(c.j % RING.n).toBe(0); expect(c.j).toBeGreaterThanOrEqual(RING.n)
      if (!c.m) expect(Math.abs(c.i % RING.n)).toBe(0)
      expect(inMainHall(c.p[0], c.p[1])).toBe(true); expect(distPoly(c.p[0], c.p[1], RING_OUTER)).toBeGreaterThan(5)
    }
    for (let a = 0; a < up.length; a++) for (let b = a + 1; b < up.length; b++) expect(Math.hypot(up[a].p[0] - up[b].p[0], up[a].p[1] - up[b].p[1])).toBeGreaterThan(6.8)
  })
})

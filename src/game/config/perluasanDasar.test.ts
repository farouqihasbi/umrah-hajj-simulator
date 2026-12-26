import { expect, test } from 'bun:test'
import type { Pt } from './haram'
import { COURTS, KA_DOME, KA_ESC, KA_ESC_RUN, KA_SMALL, kutub, terhadap } from './perluasanDasar'

// titik asli dari OpenStreetMap (ODbL, diambil 26-12-2026), sudah dalam meter dari Ka'bah
const OSM = {
  halaman: [[-26.1, -321.3], [-23.4, -282.2], [-72, -314.1], [-63.7, -275.8], [-134, -293.1], [-118.2, -257.1], [-219.6, -237.6], [-192.9, -208.5], [-263.4, -187.5], [-231.1, -165.1], [-287.7, -149.3], [-252.7, -131.2]],
  kubahKecil: [[-67.6, -295.6], [-24.3, -302.4], [-247.6, -176.9], [-270.5, -140.9]],
  eskalator: [[[6.1, -314], [6.5, -328.3]], [[5, -235.3], [5.1, -249.6]], [[-76.3, -223.1], [-80.3, -236.8]], [[-101.5, -298.5], [-105.9, -312.1]], [[-236.4, -208.2], [-247, -217.9]], [[-177.1, -156.3], [-188.1, -165.5]], [[-294.6, -116.4], [-308, -121.3]], [[-220, -87], [-233, -92]]],
} as { halaman: Pt[]; kubahKecil: Pt[]; eskalator: [Pt, Pt][] }
const jauh = (p: Pt, list: Pt[]) => Math.min(...list.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])))

test('kisi melingkar cocok dengan peta: halaman, kubah, dan eskalator paling jauh 2 m dari titik OSM', () => {
  const court = COURTS.map((c) => kutub(c.r, c.a)), small = KA_SMALL.map((c) => kutub(c.r, c.a))
  expect(court).toHaveLength(12); expect(small).toHaveLength(4); expect(KA_ESC).toHaveLength(8)
  for (const p of OSM.halaman) expect(jauh(p, court)).toBeLessThan(2)
  for (const p of OSM.kubahKecil) expect(jauh(p, small)).toBeLessThan(2)
  expect(jauh([-171.5, -255.8], [kutub(KA_DOME.r)])).toBeLessThan(2)
  for (const [top, foot] of OSM.eskalator) { expect(jauh(top, KA_ESC.map((e) => kutub(e.r, e.a)))).toBeLessThan(2); expect(jauh(foot, KA_ESC.map((e) => kutub(e.r + KA_ESC_RUN, e.a)))).toBeLessThan(2) }
})

test('kutub dan terhadap saling membalik', () => {
  for (const [r, a, s] of [[250, 12, 3], [320, -28, -4], [200, 0, 0]]) { const q = terhadap(a, ...kutub(r, a, s)); expect(q.r).toBeCloseTo(r, 6); expect(q.s).toBeCloseTo(s, 6) }
})

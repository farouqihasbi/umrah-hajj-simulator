import { MATAF_Y } from '../config/turunMataf'
import { describe, expect, test } from 'bun:test'
import { GATES, MATAF_POLY, RING_ROOF, distPoly, inPoly, toFahd } from '../config/haram'
import { INNER_RIDES, ROOF_RIDES } from '../config/haramEscalators'
import { incline } from '../config/haramStairs'
import { MATAF } from '../config/world'
import { newMission, stepMission } from '../logic/mission'
import { TAWAF_MAX_R } from './haramCrowd'
import { blockedAt } from './haramObstacles'
import { INTERIOR, INTERIOR_FLOW, INTERIOR_NEXT, INTERIOR_NOTE, INTERIOR_STEPS, UPPER_Y } from './interior'

const ids = INTERIOR_STEPS.map((s) => s.id)

describe('misi Eksplorasi Interior Masjidil Haram (master prompt V3 bagian 11)', () => {
  test('sepuluh butir alur di prompt semuanya punya langkah dan urutannya tidak mundur; butir terakhir adalah pilihan di layar selesai', () => {
    expect(INTERIOR_FLOW.length).toBe(10)
    expect(ids).toEqual(['gerbang', 'papan', 'naik', 'balkon', 'turun', 'mataf', 'mutawwif'])
    let last = 0
    for (const [, id] of INTERIOR_FLOW.slice(0, -1)) { const i = ids.indexOf(id); expect(i, id).toBeGreaterThanOrEqual(last); last = i }
    expect(INTERIOR_FLOW.at(-1)![1]).toBe('selesai')
    expect(INTERIOR_NEXT.map((n) => n.mode)).toEqual(['umrah', 'sai'])
  })

  test('mutawwif berdiri di pelataran Mataf, di luar lingkar tawaf terluar, dan tidak di dalam benda padat', () => {
    const [x, z] = INTERIOR.mutawwif
    expect(inPoly(x, z, MATAF_POLY)).toBe(true)
    expect(Math.hypot(x, z)).toBeGreaterThan(MATAF.outer + 1)
    expect(Math.hypot(x, z)).toBeGreaterThan(TAWAF_MAX_R + 1)
    expect(blockedAt(x, MATAF_Y, z)).toBe(null)
  })

  test('langkah "temui mutawwif": pemain berdiri di dekat mutawwif tetapi tidak menembusnya, dan penjelasannya ditandai belum ditinjau', () => {
    const st = INTERIOR_STEPS.at(-1)!
    expect(st.id).toBe('mutawwif'); expect(st.kind).toBe('interact'); expect(st.level).toBe(-1)
    const [px, pz] = st.route.at(-1)!, d = Math.hypot(px - INTERIOR.mutawwif[0], pz - INTERIOR.mutawwif[1])
    expect(d).toBeGreaterThan(1.2); expect(d).toBeLessThan(st.radius ?? 3)
    expect(blockedAt(px, MATAF_Y, pz)).toBe(null)
    expect(st.card!.body).toContain(INTERIOR_NOTE)
    expect(st.card!.body).toContain('tawaf'); expect(st.card!.body).toContain("sa'i")
  })

  test('simulasi jalan: mengikuti rute tiap langkah menyelesaikan misi, dan misi belum selesai sebelum mutawwif ditemui', () => {
    let m = newMission(), done = false
    const [sx, sz] = INTERIOR.start
    let x = sx, z = sz
    for (let guard = 0; guard < 400000 && !done; guard++) {
      const step = INTERIOR_STEPS[m.index], goal = step.route[Math.min(m.wp, step.route.length - 1)]
      const dx = goal[0] - x, dz = goal[1] - z, d = Math.hypot(dx, dz)
      if (d > 0.05) { x += (dx / d) * Math.min(d, 0.25); z += (dz / d) * Math.min(d, 0.25) }
      const tk = stepMission(m, INTERIOR_STEPS, 'makkah', x, z, 0.05, true, {}, { level: step.level })
      if (tk.event === 'done') { expect(step.id).toBe('mutawwif'); done = true }
      m = tk.state
    }
    expect(done).toBe(true)
    expect(Math.hypot(x - INTERIOR.mutawwif[0], z - INTERIOR.mutawwif[1])).toBeLessThan(4)
  })

  test('dari teras ke tangga Mataf lewat eskalator turun: mengikuti aturan titik jalan pun pemain tidak menabrak, tidak terbawa eskalator naik, dan tidak naik lagi', () => {
    const at = ids.indexOf('turun'), turun = incline('turun_fahd'), [vx, vz] = INTERIOR.view, RIDES = [...INNER_RIDES, ...ROOF_RIDES]
    for (const [dx, dz] of [[0, 0], [0.8, -0.8], [-0.8, 0.8]]) {
      let m = { ...newMission(), index: at, zone: 'makkah' }, x = vx + dx, z = vz + dz, y = UPPER_Y
      const naik: string[] = []
      for (let i = 0; i < 12000 && !(m.index === at + 1 && INTERIOR_STEPS[at + 1].route[m.wp] === turun.bottom); i++) {
        const [gx, gz] = INTERIOR_STEPS[m.index].route[m.wp], l = Math.hypot(gx - x, gz - z)
        x += ((gx - x) / l) * 0.1; z += ((gz - z) / l) * 0.1
        const lantai = y > UPPER_Y - 1 ? 1 : y > 1 ? 0.5 : 0
        const r = RIDES.find((q) => Math.abs(q.from[1] - y) < 0.5 && x > q.on[0] && x < q.on[1] && z > q.on[2] && z < q.on[3])
        if (r) { naik.push(`${r.group} ${r.up ? 'naik' : 'turun'}`); [x, , z] = r.to; y = Math.round((r.to[1] - 0.05) * 1000) / 1000 } else expect(blockedAt(x, y, z), `${m.index}/${m.wp} ${x.toFixed(1)}, ${y}, ${z.toFixed(1)}`).toBeNull()
        m = stepMission(m, INTERIOR_STEPS, 'makkah', x, z, 0.05, false, {}, { level: lantai }).state
      }
      expect(naik).toEqual(['selatan2 turun', 'selatan turun']); expect(y).toBe(0); expect(m.index).toBe(at + 1)
      expect(Math.hypot(x - turun.top[0], z - turun.top[1])).toBeLessThan(3.1)
    }
  })
  test('tanpa menekan tombol, langkah "temui mutawwif" tidak selesai sendiri', () => {
    const st = INTERIOR_STEPS.at(-1)!, [px, pz] = st.route.at(-1)!
    let m = { ...newMission(), index: INTERIOR_STEPS.length - 1 }
    for (let i = 0; i < 200; i++) m = stepMission(m, INTERIOR_STEPS, 'makkah', px, pz, 0.1, false, {}, { level: -1 }).state
    expect(m.done).toBe(false); expect(m.index).toBe(INTERIOR_STEPS.length - 1)
  })

  test('titik pandang balkon tetap di lantai atas', () => { expect(UPPER_Y).toBe(10.5) })

  test('misi masuk lewat Gerbang Raja Fahd dan naik dengan eskalator dalam di samping gerbang itu', () => {
    const gate = GATES.find((g) => g.id === 'fahd')!, [first, , up] = INTERIOR_STEPS
    expect(first.text).toContain('Gerbang Raja Fahd'); expect(first.text).toContain(gate.no); expect(first.route[0]).toEqual(gate.pos)
    // titik mulai di pelataran, di luar pintu, pada sumbu gerbang
    const [sa, sb] = toFahd(...INTERIOR.start), [, gb] = toFahd(...gate.pos)
    expect(Math.abs(sa)).toBeLessThan(1); expect(sb).toBeLessThan(gb - 10)
    // langkah "naik" menginjak pijakan naik kedua ruas eskalator dalam, dan berakhir di lantai atas di puncak lajur yang sama
    const rides = INNER_RIDES.filter((r) => r.up && up.route.some(([x, z]) => x > r.on[0] && x < r.on[1] && z > r.on[2] && z < r.on[3])), ride = rides[1]
    expect(rides.map((r) => r.group)).toEqual(['utara', 'utara2']); expect(up.level).toBe(1)
    const end = up.route.at(-1)!
    expect(Math.hypot(end[0] - ride.to[0], end[1] - ride.to[2])).toBeLessThan(3)
  })

  test('titik pandang misi di teras, dekat pagar yang menghadap Mataf, dan bisa ditempati', () => {
    const [x, z] = INTERIOR.view
    expect(inPoly(x, z, RING_ROOF)).toBe(true); expect(inPoly(x, z, MATAF_POLY)).toBe(false)
    expect(distPoly(x, z, MATAF_POLY)).toBeGreaterThan(1); expect(distPoly(x, z, MATAF_POLY)).toBeLessThan(3.5)
    expect(blockedAt(x, UPPER_Y, z)).toBeNull()
  })

  test('rute misi bebas benda padat: tiap ruas jalan kaki (di luar eskalator dan tangga Mataf) tidak menembus dinding, tiang, pagar atau lubang lantai', () => {
    const turun = incline('turun_fahd'), bad: string[] = []
    let prev = INTERIOR.start, floor = 0
    for (const st of INTERIOR_STEPS) st.route.forEach((p, i) => {
      // langkah "naik" dan "turun": dua ruas eskalator dengan jalan berbalik di mezanin di antaranya
      const ride = (st.id === 'naik' || st.id === 'turun') && (i === st.route.length - 4 || i === st.route.length - 1), stairs = p === turun.bottom
      if (!ride && !stairs) {
        const d = Math.hypot(p[0] - prev[0], p[1] - prev[1]), n = Math.max(1, Math.ceil(d / 0.5))
        for (let k = 0; k <= n; k++) {
          const x = prev[0] + ((p[0] - prev[0]) * k) / n, z = prev[1] + ((p[1] - prev[1]) * k) / n, why = blockedAt(x, floor < 0 ? MATAF_Y : floor * UPPER_Y, z)
          if (why) { bad.push(`${st.id}[${i}] ${why} di ${x.toFixed(1)}, ${z.toFixed(1)} (lantai ${floor})`); break }
        }
      }
      if (ride) floor += st.id === 'naik' ? 0.5 : -0.5
      if (stairs) floor = -1
      prev = p
    })
    expect(bad).toEqual([])
    expect(floor).toBe(-1)
  })
})

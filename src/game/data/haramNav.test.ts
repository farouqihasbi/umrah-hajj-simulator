import { arcadeColumns } from '../config/dindingMataf'
import { PINTU_BAWAH } from '../config/basemenFahd'
import { describe, expect, test } from 'bun:test'
import { HH, MAIN_OUTER, MATAF_POLY, RING_OUTER, RING_ROOF, porticoColumns, distSeg, floor2Columns, hallColumns, inMainHall, inPoly, ringPiers } from '../config/haram'
import { inBridge, inKa } from '../config/perluasan'
import { onEscUpper } from '../config/haramEscalators'
import { HEADROOM, INCLINES, SLAB_T, bertembok, jembatan, UPPER_H, along, holeOf, holeStart, slabY, inHole, inclineHeight, runOf, slopeOf } from '../config/haramStairs'
import { basementColumns } from '../config/lantaiMataf'
import { HIJR, KAABA } from '../config/world'
import { layangHeight } from '../config/rampSyubaikah'
import { findPath, guide, nearestNode } from '../logic/navgraph'
import { HARAM_NAV, HOTEL_NODE, NAV_PLACES } from './haramNav'

const G = HARAM_NAV, byId = new Map(G.nodes.map((n) => [n.id, n]))
const cols = [...arcadeColumns(), ...hallColumns()]

describe('graf navigasi Masjidil Haram', () => {
  test('setiap ruas menghubungkan simpul yang ada; pindah lantai hanya lewat eskalator atau lift', () => {
    expect(HH.ring).toBe(10.5)
    for (const e of G.edges) {
      const a = byId.get(e.a), b = byId.get(e.b)
      expect(a && b).toBeTruthy()
      if (e.kind === 'walk') expect(a!.floor).toBe(b!.floor)
      // bordes belok tangga luar ada di tengah ruas, belum di lantai berikutnya
      else if (!e.b.endsWith('_belok')) expect(a!.floor).not.toBe(b!.floor)
    }
  })
  test('ruas jalan kaki di lantai dasar tidak menabrak tiang, Ka\'bah, atau Hijir Ismail', () => {
    const c = Math.cos(KAABA.yaw), s = Math.sin(KAABA.yaw), bad: string[] = []
    for (const e of G.edges.filter((x) => x.kind === 'walk')) {
      const a = byId.get(e.a)!, b = byId.get(e.b)!
      if (a.floor !== 0) continue
      if (cols.some(([x, z]) => distSeg(x, z, a.pos, b.pos) <= 1.1)) bad.push(`${e.a}-${e.b}`)
      // 24 titik contoh di sepanjang ruas tidak berada di dalam Ka'bah maupun Hijir Ismail
      for (let k = 0; k <= 24; k++) {
        const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * k) / 24, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * k) / 24
        const lx = x * c - z * s, lz = x * s + z * c
        const blocked = Math.abs(lx) < KAABA.sizeX / 2 + 2 && lz < KAABA.sizeZ / 2 + 2 && lz > -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness + 2)
        if (blocked) bad.push(`${e.a}-${e.b} (Ka'bah)`)
      }
    }
    expect([...new Set(bad)]).toEqual([])
  })
  test('simpul lantai atas berada di teras, ruang shalat lantai 2, atau lantai atas bangunan eskalator; simpul Mataf berada di pelataran', () => {
    // lantai atas = teras di atas serambi, ruang shalat lantai 2, atau bordes/galeri/jembatan bangunan eskalator, dan tidak di dalam lubang tangga/ramp
    for (const nd of G.nodes.filter((x) => x.floor === 1)) expect({ id: nd.id, on: (inPoly(nd.pos[0], nd.pos[1], RING_ROOF) || inMainHall(nd.pos[0], nd.pos[1]) || onEscUpper(nd.pos[0], nd.pos[1]) || inKa(nd.pos[0], nd.pos[1]) || layangHeight(nd.pos[0], nd.pos[1]) === UPPER_H) && !inHole(nd.pos[0], nd.pos[1]) }).toEqual({ id: nd.id, on: true })
    for (const id of ['mataf_w', 'mataf_nw', 'mataf_n', 'mataf_e', 'mataf_s', 'hajar']) { const nd = byId.get(id)!; expect({ id, on: inPoly(nd.pos[0], nd.pos[1], MATAF_POLY) }).toEqual({ id, on: true }) }
    expect(inPoly(byId.get('umrah_a')!.pos[0], byId.get('umrah_a')!.pos[1], MAIN_OUTER)).toBe(true)
  })
  test('setiap tujuan bisa dicapai dari balkon lantai atas dan dari pintu hotel', () => {
    for (const p of NAV_PLACES) {
      expect({ to: p.id, ok: !!findPath(G, 'balkon', p.id) }).toEqual({ to: p.id, ok: true })
      expect({ to: p.id, ok: !!findPath(G, HOTEL_NODE, p.id) }).toEqual({ to: p.id, ok: true })
    }
  })
  test('di dalam Gerbang Raja Fahd: turun dan naik lewat eskalator dalam yang searah; mode aksesibilitas memakai lift', () => {
    const esd = (p: string[]) => p.filter((id) => id.startsWith('esd_'))
    // tangga dan lift di samping gerbang lebih dekat; bila ditutup, rute memakai eskalator
    const jalan = findPath(G, 'g_fahd', 'lt2_depan')!; expect(jalan.some((id) => id === 'tgf_selatan_1' || id === 'tgf_utara_1' || id === 'lift_fahd_1')).toBe(true)
    const E = { ...G, edges: G.edges.map((e) => (e.kind === 'stairs' || e.kind === 'lift' ? { ...e, closed: true } : e)) }
    const down = findPath(E, 'lt2_depan', 'g_fahd')!, access = findPath(G, 'lt2_depan', 'g_fahd', { accessible: true })!
    expect(esd(down).some((id) => id.endsWith('_turun_1'))).toBe(true); expect(esd(down).some((id) => id.includes('_naik_'))).toBe(false); expect(down).not.toContain('lift_0')
    expect(access).toContain('lift_fahd_1'); expect(access).toContain('lift_fahd_0'); expect(access.some((id) => id.endsWith('_turun_1') || id.endsWith('_turun_0') || id === 'tangga_0')).toBe(false)
    // eskalator searah: naik tidak bisa lewat eskalator turun
    const up = findPath(E, 'g_fahd', 'lt2_depan')!, i0 = up.findIndex((id) => id.endsWith('_naik_0')), i1 = up.findIndex((id) => id.endsWith('_naik_1'))
    expect(i0).toBeGreaterThan(-1); expect(i1).toBe(i0 + 1); expect(up.some((id) => id.includes('_turun_'))).toBe(false)
    // dari balkon teras barat ke Ka'bah: sarana turun terdekat adalah lift atau tangga teras, bukan eskalator; pengguna kursi roda lewat lift
    const west = findPath(G, 'balkon', 'hajar')!
    expect(west.includes('lift_0') || west.includes('tangga_0')).toBe(true); expect(west.some((id) => id.startsWith('esd_') || id.startsWith('esk_'))).toBe(false)
    expect(findPath(G, 'balkon', 'hajar', { accessible: true })).toContain('lift_0')
  })
  test('pengalihan rute: eskalator dalam turun ditutup, rute beralih ke sarana lain; semua akses ditutup, tidak ada rute', () => {
    const closeDown = { ...G, edges: G.edges.map((e) => (e.a.startsWith('esd_') && e.a.endsWith('_turun_1') && e.kind === 'escalator' ? { ...e, closed: true } : e)) }
    const alt = findPath(closeDown, 'lt2_depan', 'g_fahd')!
    expect(alt).toBeTruthy(); expect(alt.some((id) => id.startsWith('esd_') && id.endsWith('_turun_0'))).toBe(false)
    const closeAll = { ...G, edges: G.edges.map((e) => (e.kind !== 'walk' ? { ...e, closed: true } : e)) }
    expect(findPath(closeAll, 'balkon', 'hajar')).toBeNull()
  })
  test('kembali ke hotel dari Mataf lewat Gerbang Raja Abdulaziz; petunjuk berakhir saat tiba', () => {
    const p = findPath(G, 'mataf_w', HOTEL_NODE)!
    expect(p.indexOf('abdulaziz')).toBeGreaterThan(0)
    expect(p[p.length - 1]).toBe(HOTEL_NODE)
    const h = byId.get(HOTEL_NODE)!
    expect(guide(G, h.pos[0], h.pos[1] - 1, 0, HOTEL_NODE)).toEqual({ arrived: true })
    const g1 = guide(G, -62, 12, 0, HOTEL_NODE)
    expect(g1 && !g1.arrived && g1.guidance.remaining).toBeGreaterThan(200)
    expect(nearestNode(G, -80, -15, 1)?.id).toBe('balkon')
  })

  test('ruas jalan kaki lantai atas tidak menabrak tiang lantai 2, kaki lengkung, atau lubang tangga dan ramp', () => {
    const up = [...floor2Columns(), ...ringPiers()], bad: string[] = []
    for (const e of G.edges.filter((x) => x.kind === 'walk')) {
      const a = byId.get(e.a)!, b = byId.get(e.b)!
      if (a.floor !== 1) continue
      if (up.some(([x, z]) => distSeg(x, z, a.pos, b.pos) <= 1.6)) bad.push(`${e.a}-${e.b} (tiang)`)
      for (let k = 0; k <= 40; k++) {
        const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * k) / 40, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * k) / 40
        if (inHole(x, z)) bad.push(`${e.a}-${e.b} (lubang)`)
        if (!inPoly(x, z, RING_ROOF) && !inMainHall(x, z) && !onEscUpper(x, z) && !inKa(x, z) && !inBridge(x, z) && layangHeight(x, z) !== UPPER_H) bad.push(`${e.a}-${e.b} (di luar lantai)`)
      }
    }
    expect([...new Set(bad)]).toEqual([])
  })
  test('ruas jalan kaki lantai dasar tidak menembus badan tangga atau ramp', () => {
    const bad: string[] = []
    for (const e of G.edges.filter((x) => x.kind === 'walk')) {
      const a = byId.get(e.a)!, b = byId.get(e.b)!
      if (a.floor !== 0) continue
      for (let k = 0; k <= 60; k++) {
        const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * k) / 60, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * k) / 60
        // di bawah bagian yang tingginya lebih dari 2,4 m orang masih bisa lewat
        for (const i of INCLINES) { const h = inclineHeight(i, x, z), turun = i.h0 < 0; if (h !== null && (turun ? h < -0.05 && along(i, x, z).t >= holeStart(i) : h < 2.4)) bad.push(`${e.a}-${e.b} (${i.id})`) }
      }
    }
    expect([...new Set(bad)]).toEqual([])
  })
  test('tangga dan ramp: tapak bebas tiang, lubang berada di pelatnya, tinggi bebas cukup, kemiringan sesuai catatan', () => {
    const ground = [...arcadeColumns(), ...hallColumns()], lorong = [...basementColumns(), ...arcadeColumns(), ...porticoColumns()], up = [...floor2Columns(), ...ringPiers()]
    for (const i of INCLINES) {
      const run = runOf(i)
      for (let t = 0; t <= 1.0001; t += 0.02) for (const s of [-1, 0, 1]) {
        const ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run
        const x = i.bottom[0] + ux * run * t - uz * s * (i.width / 2), z = i.bottom[1] + uz * run * t + ux * s * (i.width / 2)
        // jalan turun: tiang lorong di bawah, dan tiang lantai dasar hanya di sekitar lubangnya
        const down = i.h0 < 0, luar = i.slab === 'basemen', near = down ? [...lorong, ...(t >= holeStart(i) ? ground : [])] : ground
        expect(Math.min(...near.map((c) => Math.hypot(c[0] - x, c[1] - z))), `${i.id} tiang dasar`).toBeGreaterThan(down ? 1 : 1.5)
        if (!down && t >= holeStart(i)) expect(Math.min(...up.map((c) => Math.hypot(c[0] - x, c[1] - z))), `${i.id} tiang atas`).toBeGreaterThan(1.5)
        expect(i.slab === 'perluasan' ? inKa(x, z) : luar || bertembok(i) || jembatan(i) ? !inPoly(x, z, MAIN_OUTER) : inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, MATAF_POLY), `${i.id} di bawah atap`).toBe(true)
        // di luar lubang, jarak bidang miring ke sisi bawah pelat tidak kurang dari tinggi bebas
        if (t < holeStart(i)) expect(slabY(i) - SLAB_T - i.h0 - t * (i.h1 - i.h0)).toBeGreaterThanOrEqual(HEADROOM - 0.2)
      }
      if (i.slab) for (const [x, z] of holeOf(i)) expect(i.slab === 'teras' ? inPoly(x, z, RING_ROOF) : i.slab === 'perluasan' ? inKa(x, z) : i.slab === 'basemen' ? !inPoly(x, z, MAIN_OUTER) : inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, MATAF_POLY), `${i.id} lubang di pelat`).toBe(true)
      expect(inclineHeight(i, i.bottom[0], i.bottom[1])).toBeCloseTo(i.h0)
      expect(inclineHeight(i, i.top[0], i.top[1])).toBeCloseTo(i.h1)
      expect(along(i, (i.bottom[0] + i.top[0]) / 2, (i.bottom[1] + i.top[1]) / 2).t).toBeCloseTo(0.5)
    }
    const deg = (id: string) => (slopeOf(INCLINES.find((i) => i.id === id)!) * 180) / Math.PI
    expect(deg('tangga')).toBeGreaterThan(25); expect(deg('tangga')).toBeLessThan(35)
    // ramp 1:7 (sekitar 8°): jauh lebih landai daripada tangga
    expect(deg('ramp')).toBeGreaterThan(7.5); expect(deg('ramp')).toBeLessThan(8.5)
    expect(inPoly(-84.75, 34.4, RING_OUTER)).toBe(true)
  })
  test('rute ke lantai atas: biasa boleh lewat tangga; aksesibilitas tanpa eskalator dan tangga, lift jalur utama dan ramp alternatif; semua akses mekanis mati, tangga dan ramp tetap bisa', () => {
    const access = findPath(G, 'mataf_w', 'lt2_barat', { accessible: true })!
    for (const e of access.slice(1).map((id, k) => [access[k], id])) {
      const edge = G.edges.find((x) => (x.a === e[0] && x.b === e[1]) || (x.b === e[0] && x.a === e[1]))!
      expect(['walk', 'lift', 'ramp']).toContain(edge.kind)
    }
    // kursi roda: lift jalur utama, juga ketika ramp jauh lebih dekat (dari Gerbang Umrah ke ruang shalat lantai 2)
    const wheel = findPath(G, 'umrah', 'lt2_barat', { accessible: true })!
    expect(wheel).toContain('lift_1'); expect(wheel).not.toContain('ramp_0')
    // rute biasa dari tempat yang sama boleh lewat ramp
    expect(findPath(G, 'umrah', 'lt2_barat')).toContain('ramp_1')
    // lift ditutup: rute kursi roda beralih ke ramp sebagai alternatif
    const liftOff = { ...G, edges: G.edges.map((e) => (e.kind === 'lift' ? { ...e, closed: true } : e)) }
    expect(findPath(liftOff, 'umrah', 'lt2_barat', { accessible: true })).toContain('ramp_1')
    // setiap tujuan di peta tetap terjangkau dengan rute kursi roda (kecuali mezanin Pintu 15 Mas'a, mezanin dan basemen sayap Raja Fahd: di peta hanya tangga dan eskalator yang sampai ke sana), dan tidak ada yang memakai ramp selama lift tersedia
    for (const p of NAV_PLACES) { const r = findPath(G, HOTEL_NODE, p.id, { accessible: true }); const mez = p.id.startsWith('mz_') || p.id === 'pm_15_dalam' || p.id.startsWith('bf_') || PINTU_BAWAH.some((q) => p.id === `pt_${q.no}`); expect({ to: p.id, ok: !!r }).toEqual({ to: p.id, ok: !mez }); if (!r) continue; const i = r!.indexOf('ramp_0'); expect({ to: p.id, lewatRamp: i >= 0 && (r![i + 1] === 'ramp_1' || r![i - 1] === 'ramp_1') }).toEqual({ to: p.id, lewatRamp: false }) }
    // dari teras selatan turun ke Mataf: tangga lebih dekat daripada eskalator
    expect(findPath(liftOff, 'teras_s', 'mataf_w')).toContain('tangga_0')
    const noMachines = { ...G, edges: G.edges.map((e) => (e.kind === 'escalator' || e.kind === 'lift' ? { ...e, closed: true } : e)) }
    expect(findPath(noMachines, 'mataf_w', 'balkon')).toContain('tangga_1')
    expect(findPath(noMachines, 'umrah_b', 'balkon', { accessible: true })).toContain('ramp_1')
    // Mataf 4,9 m di bawah lantai dasar dan tidak punya ramp: tanpa lift, kursi roda memang tidak bisa turun ke sana
    expect(findPath(noMachines, 'umrah_b', 'mataf_w', { accessible: true })).toBeNull(); expect(findPath(G, 'umrah_b', 'mataf_w', { accessible: true })).toContain('lift_m')
  })
})

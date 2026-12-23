import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HIJR, KAABA, MATAF, START_ANGLE, kaabaToWorld } from '../config/world'
import { KB } from '../data/kb'
import { autoTawafVelocity } from './auto'
import { CLEAR, COMPANION, COMPANION_LINES, SAFE_RADIUS, companionCue, companionStep, companionTarget, forbidden, hasCompanion, safe, worldToKaaba, type Pt } from './companion'

/** pembangkit acak tetap supaya uji bisa diulang */
function rng(seed: number) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

describe('area terlarang: Ka\'bah dan Hijir Ismail', () => {
  test('koordinat lokal adalah kebalikan kaabaToWorld', () => {
    for (const [lx, lz] of [[3, -7], [-5, 5.85], [0, 0], [5.75, -15]] as Pt[]) {
      const [x, z] = kaabaToWorld(lx, lz), [bx, bz] = worldToKaaba(x, z)
      expect(bx).toBeCloseTo(lx, 9); expect(bz).toBeCloseTo(lz, 9)
    }
  })
  test('pusat Ka\'bah, bagian dalam Hijr, dinding Hijr dan celahnya terlarang; pelataran tidak', () => {
    const w = (lx: number, lz: number) => forbidden(...kaabaToWorld(lx, lz))
    expect(w(0, 0)).toBe(true)
    expect(w(0, -(KAABA.sizeZ / 2 + 4))).toBe(true) // di dalam Hijr
    expect(w(0, -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness / 2))).toBe(true) // di dinding lengkung terjauh
    expect(w(HIJR.halfWidth + HIJR.wallThickness / 4, -(KAABA.sizeZ / 2 + 1))).toBe(true) // celah di ujung dinding
    expect(w(0, -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness + 1))).toBe(false)
    expect(w(0, KAABA.sizeZ / 2 + 1)).toBe(false)
    expect(w(KAABA.sizeX / 2 + 1, 0)).toBe(false)
  })
  test('di luar jari-jari aman tidak ada titik terlarang', () => {
    for (let a = 0; a < 720; a++) { const t = (a / 720) * Math.PI * 2; expect(forbidden(Math.cos(t) * SAFE_RADIUS, Math.sin(t) * SAFE_RADIUS, CLEAR)).toBe(false) }
  })
  test('safe selalu menghasilkan titik di luar area terlarang, dan tidak mengubah titik yang sudah aman', () => {
    for (let x = -22; x <= 22; x += 0.5) for (let z = -22; z <= 22; z += 0.5) {
      const p = safe([x, z])
      expect(forbidden(p[0], p[1], CLEAR - 1e-6)).toBe(false)
      if (!forbidden(x, z, CLEAR)) expect(p).toEqual([x, z])
    }
    expect(forbidden(...safe([0, 0]))).toBe(false)
  })
})

describe('pendamping tidak pernah berada di dalam Hijir Ismail atau Ka\'bah', () => {
  test('tempat berdiri aman untuk semua posisi dan arah pemain di pelataran', () => {
    let n = 0
    for (let x = -30; x <= 30; x += 1) for (let z = -30; z <= 30; z += 1) for (let h = 0; h < 16; h++) {
      const t = companionTarget([x, z], (h / 16) * Math.PI * 2)
      expect(forbidden(t[0], t[1], CLEAR - 1e-6)).toBe(false); n++
    }
    expect(n).toBeGreaterThan(50000)
  })
  test('seluruh jalur pendamping selama tujuh putaran tawaf otomatis berada di luar, pada berbagai jari-jari', () => {
    const dt = 1 / 30
    for (const r0 of [MATAF.inner + 0.5, 10, 12, 14, 17, 20, 30, 45]) {
      let x = Math.cos(START_ANGLE) * r0, z = -Math.sin(START_ANGLE) * r0
      let pos: Pt = companionTarget([x, z], 0), steps = 0, turned = 0, last = Math.atan2(-z, x), far = 0
      while (turned < Math.PI * 2 * 7 && steps < 200000) {
        const [vx, vz] = autoTawafVelocity(x, z, 3.2, r0, MATAF.outer - 3)
        // pemain sendiri tertahan dinding: bila langkahnya masuk area terlarang, ia bergeser keluar
        const np = safe([x + vx * dt, z + vz * dt]); const heading = Math.atan2(np[0] - x, np[1] - z); x = np[0]; z = np[1]
        pos = companionStep(pos, companionTarget([x, z], heading), dt).pos
        expect(forbidden(pos[0], pos[1], CLEAR - 1e-6)).toBe(false)
        far = Math.max(far, Math.hypot(pos[0] - x, pos[1] - z))
        const a = Math.atan2(-z, x); let d = a - last; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; turned += d; last = a; steps++
      }
      expect(turned).toBeGreaterThanOrEqual(Math.PI * 2 * 7)
      // dan ia tetap mendampingi: tidak tertinggal jauh dari pemain
      expect(far).toBeLessThan(SAFE_RADIUS * 2)
    }
  })
  test('pemain bergerak acak, termasuk berpindah tempat mendadak: jalur pendamping tetap di luar', () => {
    const rand = rng(20261116)
    let p: Pt = [20, 0], pos: Pt = companionTarget(p, 0)
    for (let i = 0; i < 60000; i++) {
      if (i % 997 === 0) p = safe([(rand() - 0.5) * 60, (rand() - 0.5) * 60])
      const h = rand() * Math.PI * 2, sp = rand() * 6.4, dt = 0.01 + rand() * 0.09
      p = safe([p[0] + Math.sin(h) * sp * dt, p[1] + Math.cos(h) * sp * dt])
      pos = companionStep(pos, companionTarget(p, h), dt).pos
      expect(forbidden(pos[0], pos[1], CLEAR - 1e-6)).toBe(false)
    }
  })
  test('pendamping yang entah bagaimana berada di dalam langsung dikeluarkan pada langkah berikutnya', () => {
    for (const start of [[0, 0], kaabaToWorld(0, -(KAABA.sizeZ / 2 + 4)), kaabaToWorld(2, -10)] as Pt[]) {
      const r = companionStep(start, companionTarget([25, 0], 0), 1 / 60)
      expect(forbidden(r.pos[0], r.pos[1], CLEAR - 1e-6)).toBe(false)
    }
  })
})

describe('mengikuti pemain', () => {
  test('berdiri di sisi kanan-belakang; saat tawaf itu sisi luar', () => {
    // pemain di timur Ka'bah berjalan ke utara (berlawanan arah jarum jam): pendamping lebih jauh dari Ka'bah
    const t = companionTarget([30, 0], Math.PI)
    expect(t[0]).toBeCloseTo(30 + COMPANION.side, 6)
    expect(t[1]).toBeCloseTo(COMPANION.back, 6)
    expect(Math.hypot(t[0], t[1])).toBeGreaterThan(30)
  })
  test('menyusul dengan kecepatan terbatas, berhenti saat tiba, dan langsung pindah bila pemain berpindah jauh', () => {
    const a = companionStep([40, 40], [40, 43], 0.1)
    expect(a.moving).toBe(true); expect(a.pos[1]).toBeCloseTo(40 + COMPANION.speed * 0.1, 6)
    expect(companionStep([40, 40], [40, 40.1], 0.1)).toEqual({ pos: [40, 40], moving: false })
    expect(companionStep([40, 40], [140, 40], 0.1)).toEqual({ pos: [140, 40], moving: false })
  })
  test('hanya untuk peran jamaah di mode umrah dan latihan sa\'i', () => {
    expect(hasCompanion('umrah', 'jamaah')).toBe(true); expect(hasCompanion('sai', 'jamaah')).toBe(true)
    for (const m of ['free', 'mwHaram', 'interior', 'madinah', 'haji']) expect(hasCompanion(m, 'jamaah')).toBe(false)
    expect(hasCompanion('umrah', 'mutawwif')).toBe(false)
  })
})

describe('kalimat pendamping', () => {
  test('semua kalimat adalah kalimat knowledge base dari topik yang disebut', () => {
    for (const l of Object.values(COMPANION_LINES)) {
      const t = KB.find((k) => k.id === l.topic)!
      expect([t.summary, ...t.points, ...t.qa.map((x) => x.a)]).toContain(l.text)
    }
  })
  test('tiap fase umrah punya isyarat; lampu hijau hanya saat sa\'i', () => {
    for (const p of ['toStart', 'tawaf', 'maqam', 'zamzam', 'toSafa', 'tahallul']) expect(companionCue(p, false)).toBe(p as never)
    expect(companionCue('sai', false)).toBe('sai'); expect(companionCue('sai', true)).toBe('hijau')
    expect(companionCue('tawaf', true)).toBe('tawaf')
    expect(companionCue('done', false)).toBeNull(); expect(companionCue('hijau', false)).toBeNull()
  })
  test('modul pendamping tidak menyentuh store atau status ritual', () => {
    const src = readFileSync(join(import.meta.dir, 'companion.ts'), 'utf8')
    expect(src).not.toMatch(/useGame|ihramNext|ihramDo|setState|state\/store|stepTawaf|stepSai/)
  })
})

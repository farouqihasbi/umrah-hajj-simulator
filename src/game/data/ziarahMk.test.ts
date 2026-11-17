import { describe, expect, test } from 'bun:test'
import { HILL, HILL_ANGLE, HILL_RUN, MK_STOP, hillHeight } from '../config/makkahSites'
import { JAMAAH_MISSIONS } from '../logic/roles'
import { blockedAt } from './haramObstacles'
import { BUS_DESTINATIONS, HOTSPOTS, MK_DESTINATIONS, ZONES, exitFor, stepsFor, type ZoneId } from './madinahMission'
import { ZAMZAM_START } from './zamzam'
import { MK_SITES, ZIARAH_MK_STEPS, isMakkahSite } from './ziarahMk'

describe('ziarah sejarah Makkah: misi', () => {
  test('terdaftar sebagai misi dan mengunjungi kedua lokasi berurutan, berangkat dan pulang di Makkah', () => {
    expect(stepsFor('ziarahMk')).toBe(ZIARAH_MK_STEPS)
    expect(JAMAAH_MISSIONS.some((m) => m.mode === 'ziarahMk')).toBe(true)
    expect([...new Set(ZIARAH_MK_STEPS.map((s) => s.zone))]).toEqual(['makkah', 'jabalnur', 'jabaltsur'])
    expect(ZIARAH_MK_STEPS[0].zone).toBe('makkah'); expect(ZIARAH_MK_STEPS[ZIARAH_MK_STEPS.length - 1].zone).toBe('makkah')
    expect(new Set(ZIARAH_MK_STEPS.map((s) => s.id)).size).toBe(ZIARAH_MK_STEPS.length)
  })
  test('tiap lokasi punya halte, tujuan bus, papan sejarah, dan tidak tercampur dengan bus ziarah Madinah', () => {
    for (const s of MK_SITES) {
      const z = s.zone as ZoneId
      expect(isMakkahSite(z)).toBe(true); expect(ZONES[z].bus).not.toBeNull(); expect(ZONES[z].trip).toContain('perkiraan')
      expect(MK_DESTINATIONS).toContain(z); expect(BUS_DESTINATIONS).not.toContain(z)
      expect(HOTSPOTS.some((h) => h.zone === z && h.action.type === 'bus')).toBe(true)
      expect(HOTSPOTS.some((h) => h.zone === z && h.action.type === 'info')).toBe(true)
      expect(exitFor('makkah', z)?.action.type).toBe('bus')
    }
    expect(MK_DESTINATIONS).toContain('makkah'); expect(isMakkahSite('makkah')).toBe(false); expect(isMakkahSite('uhud')).toBe(false)
    // pintu hotel dan mal di pelataran tidak berubah
    expect(exitFor('makkah', 'zlobby')?.id).toBe('mk-hotel'); expect(exitFor('makkah', 'mall')?.id).toBe('mk-mall')
  })
  test('isi sejarah: tiap lokasi menyebut peristiwanya, menandai perkiraan, dan menyatakan bukan bagian ibadah umrah atau haji', () => {
    const nur = MK_SITES[0], tsur = MK_SITES[1]
    expect(nur.board).toContain('wahyu pertama'); expect(nur.board).toContain('Al-‘Alaq')
    expect(tsur.board).toContain('hijrah'); expect(tsur.board).toContain('Abu Bakar'); expect(tsur.board).toContain('At-Taubah ayat 40')
    for (const s of MK_SITES) { expect(s.atCave).toContain('bukan bagian dari rangkaian ibadah umrah atau haji'); expect(s.board).toContain('dipersingkat') }
  })
})

describe('ziarah sejarah Makkah: tata ruang', () => {
  test('halte di pelataran depan hotel: titik interaksi, titik turun dan bus tidak di dalam bangunan atau fasilitas', () => {
    const [bx, bz] = MK_STOP.bus
    for (const [x, z] of [MK_STOP.at, MK_STOP.arrive, ZAMZAM_START, [bx - 5.5, bz - 1.3], [bx + 5.5, bz + 1.3], [bx - 5.5, bz + 1.3], [bx + 5.5, bz - 1.3]]) expect(blockedAt(x, 0, z)).toBeNull()
    // bus tidak menutupi halte, titik turun, atau jalan dari titik mulai misi ke halte
    for (const [x, z] of [MK_STOP.at, MK_STOP.arrive, ZAMZAM_START]) expect(Math.abs(x - bx) < 6.2 && Math.abs(z - bz) < 2).toBe(false)
    expect(Math.hypot(MK_STOP.at[0] - ZAMZAM_START[0], MK_STOP.at[1] - ZAMZAM_START[1])).toBeLessThan(30)
  })
  test('jalur daki: tanjakan landai, ketinggian menyambung dari tanah ke teras', () => {
    expect(HILL.rise / HILL_RUN).toBeLessThanOrEqual(0.21)
    expect(HILL_ANGLE).toBeCloseTo(Math.atan(HILL.rise / HILL_RUN), 9)
    expect(hillHeight(...HILL.foot)).toBeCloseTo(0, 6); expect(hillHeight(...HILL.top)).toBeCloseTo(HILL.rise, 6)
    expect(hillHeight(0, (HILL.foot[1] + HILL.top[1]) / 2)).toBeCloseTo(HILL.rise / 2, 6)
    expect(hillHeight(...HILL.cave)).toBe(HILL.rise); expect(hillHeight(20, 0)).toBe(0); expect(hillHeight(...HILL.board)).toBe(0)
    // ujung atas jalur tepat di tepi teras
    expect(HILL.top[1]).toBe(HILL.terrace.z + HILL.terrace.d / 2)
  })
  test('lintasan langkah tiap lokasi: naik lewat jalur sampai depan gua, turun lewat jalur yang sama; tinggi tidak pernah melompat', () => {
    for (const s of MK_SITES) {
      const steps = ZIARAH_MK_STEPS.filter((x) => x.zone === s.zone)
      expect(steps.map((x) => x.kind)).toEqual(['interact', 'reach', 'reach'])
      const pts = [ZONES[s.zone as ZoneId].spawn, ...steps.flatMap((x) => x.route)]
      let top = 0
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25)
        let prev = hillHeight(ax, az)
        for (let k = 1; k <= n; k++) { const h = hillHeight(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n); expect(Math.abs(h - prev)).toBeLessThan(0.2); prev = h; top = Math.max(top, h) }
      }
      expect(top).toBe(HILL.rise)
      expect(hillHeight(...pts[pts.length - 1])).toBe(0)
      // titik tujuan di depan mulut gua berada di teras
      expect(hillHeight(...steps[1].route[steps[1].route.length - 1])).toBe(HILL.rise)
    }
  })
})

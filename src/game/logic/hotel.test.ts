import { describe, expect, test } from 'bun:test'
import { HOTELS, floorOfZone, hotelOfZone } from '../data/hotels'
import { ZAMZAM_STEPS } from '../data/zamzam'
import { ZONES, exitFor, type ZoneId } from '../data/madinahMission'
import { newMission, stepMission, type Pt } from './mission'
import { ROOM_BEDS, checkIn, hasAccess, liftFloors, liftIndicator, roomingIssues, roomingList } from './hotel'

describe('sistem hotel', () => {
  test('rooming list: pemain ada di kamarnya, tidak melebihi kapasitas, tanpa nomor ganda', () => {
    for (const h of Object.values(HOTELS)) for (const female of [false, true]) {
      const rows = roomingList(h, 'Fulan', female)
      expect(roomingIssues(rows)).toEqual([])
      const mine = rows.filter((r) => r.mine)
      expect(mine.length).toBe(1)
      expect(mine[0].guests[0]).toBe('Fulan')
      expect(mine[0].guests.length).toBeLessThanOrEqual(ROOM_BEDS[h.type])
      expect(mine[0].women).toBe(female)
    }
  })
  test('teman sekamar pemain sejenis; kamar campuran hanya kamar keluarga', () => {
    for (const h of Object.values(HOTELS)) {
      expect(h.mates.pria.every((n) => n.startsWith('Pak'))).toBe(true)
      expect(h.mates.wanita.every((n) => n.startsWith('Bu'))).toBe(true)
      for (const r of h.others) {
        if (r.women === true) expect(r.guests.every((n) => n.startsWith('Bu'))).toBe(true)
        if (r.women === false) expect(r.guests.every((n) => n.startsWith('Pak'))).toBe(true)
        if (r.women === null) expect(r.type).toBe('family')
      }
    }
  })
  test('check-in memberi nomor kamar, lantai dan tipe milik hotel itu; nama kosong tetap diterima', () => {
    const s = checkIn(HOTELS.zamzam, '  ', false)
    expect(s).toEqual({ hotel: 'zamzam', room: '1207', floor: 12, type: 'quad', mates: ['Pak Hasan', 'Pak Yusuf', 'Pak Rahmat'] })
    expect(roomingList(HOTELS.zamzam, '  ', false).find((r) => r.mine)?.guests[0]).toBe('Jamaah')
    expect(checkIn(HOTELS.madinah, 'A', true).mates).toEqual(['Bu Aminah'])
  })
  test('kartu kamar hanya berlaku di hotel tempat check-in', () => {
    const s = checkIn(HOTELS.zamzam, 'A', false)
    expect(hasAccess(HOTELS.zamzam, s)).toBe(true)
    expect(hasAccess(HOTELS.madinah, s)).toBe(false)
    expect(hasAccess(HOTELS.zamzam, null)).toBe(false)
  })
  test('panel lift: tanpa kartu hanya lobi; dengan kartu lantai kamar terbuka; lantai sekarang tidak bisa dipilih', () => {
    const h = HOTELS.zamzam, s = checkIn(h, 'A', false)
    const open = (st: typeof s | null, at: number) => liftFloors(h, st, at).filter((f) => f.enabled).map((f) => f.floor)
    expect(open(null, 0)).toEqual([])
    expect(open(s, 0)).toEqual([12])
    expect(open(s, 12)).toEqual([0])
    expect(open(null, 12)).toEqual([0])
    expect(liftFloors(h, s, 12).find((f) => f.here)?.floor).toBe(12)
    expect(liftFloors(h, s, 0).filter((f) => f.floor !== 0 && f.floor !== 12).every((f) => !f.enabled)).toBe(true)
  })
  test('penunjuk lantai lift bergerak dari asal ke tujuan', () => {
    expect(liftIndicator(0, 12, 0)).toBe('L')
    expect(liftIndicator(0, 12, 0.5)).toBe('6')
    expect(liftIndicator(0, 12, 1)).toBe('12')
    expect(liftIndicator(12, 0, 2)).toBe('L')
  })
  test('zona hotel dikenali dan lantainya benar', () => {
    expect(hotelOfZone('zkor')?.id).toBe('zamzam')
    expect(hotelOfZone('kamar')?.id).toBe('madinah')
    expect(hotelOfZone('mall')).toBeNull()
    expect(floorOfZone(HOTELS.zamzam, 'zroom')).toBe(12)
    expect(floorOfZone(HOTELS.zamzam, 'zlobby')).toBe(0)
  })
  test('misi Tower Zamzam: urutan check-in → lift → kamar → mal → kamar, id langkah unik', () => {
    const ids = ZAMZAM_STEPS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ZAMZAM_STEPS.length).toBe(15)
    const at = (id: string) => ids.indexOf(id)
    expect(at('checkin')).toBeLessThan(at('lift'))
    expect(at('lift')).toBeLessThan(at('kamar'))
    expect(at('simpan')).toBeLessThan(at('istirahat'))
    expect(at('istirahat')).toBeLessThan(at('belikurma'))
    expect(at('belikurma')).toBeLessThan(at('simpanoleh'))
    expect(ZAMZAM_STEPS[0].zone).toBe('makkah')
    expect(ZAMZAM_STEPS[ZAMZAM_STEPS.length - 1].zone).toBe('zroom')
    // semua langkah interaksi punya teks tombol
    for (const s of ZAMZAM_STEPS) if (s.kind === 'interact') expect(!!s.prompt).toBe(true)
  })
  test('misi Tower Zamzam bisa diselesaikan lewat pintu dan lift: lobi → koridor → kamar → mal → kamar', () => {
    let st = newMission(), zone: ZoneId = 'makkah', pos: Pt = [-140, 298]
    const zones: ZoneId[] = [zone]
    for (let i = 0; i < 3000 && !st.done; i++) {
      const step = ZAMZAM_STEPS[st.index]
      const exit: ReturnType<typeof exitFor> = step.zone !== zone ? exitFor(zone, step.zone as ZoneId) : null
      const t = stepMission(st, ZAMZAM_STEPS, zone, pos[0], pos[1], 0.5, true, exit ? { [zone]: exit.pos } : {}, { level: step.level, taskDone: step.kind === 'task' })
      st = t.state
      if (t.finished) continue
      if (t.viaBus && t.near && exit?.action.type === 'travel') { zone = exit.action.to; pos = exit.action.arrive ?? ZONES[zone].spawn; zones.push(zone); continue }
      if (t.goal) pos = t.goal
    }
    expect(st.done).toBe(true)
    expect(zones).toEqual(['makkah', 'zlobby', 'zkor', 'zroom', 'zkor', 'zlobby', 'mall', 'zlobby', 'zkor', 'zroom'])
  })
})

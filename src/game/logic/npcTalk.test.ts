import { describe, expect, test } from 'bun:test'
import { TALKS } from '../data/hari1'
import { MIQAT_TALKS } from '../data/miqat'
import { HOTSPOTS } from '../data/madinahMission'
import { MW_TALKS } from '../data/mw'
import { NPC_BY_ID, NPC_JAMAAH, NPC_PROFILES, TRAVEL_GROUP } from '../data/npc'
import { TL_TALKS } from '../data/tl'
import { departWithPlayer, groupPhase, nextBoarders, reconcile, seat } from './boarding'
import { ROSTER, SEATS, STOPS, excursionParty, partyForChapter, type Party } from './group'
import { INCIDENTS, trigger } from './incident'
import { seatOf } from './npc'
import { hotelForZone, npcTalkKey, roomLine, seatLine, talkFor, travelLine, type TalkCtx } from './npcTalk'
import { groupRooming, stayFor } from './rooming'

const ctx = (over: Partial<TalkCtx> = {}): TalkCtx => ({ mode: 'hari1', zone: 'city', female: false, stay: null, ...over })
const kota = (p: Party, step: string | null, quba: boolean, arrived = false) => { const g = groupPhase(step, quba, arrived); return reconcile(p, g.phase, g.at, quba ? STOPS.halteQuba : STOPS.halteNabawi) }
const text = (t: NonNullable<ReturnType<typeof talkFor>>) => [t.open, ...t.options.flatMap((o) => [o.q, o.a])].join(' ')

describe('percakapan NPC: bentuk', () => {
  test('setiap NPC penting, pengemudi dan kedua resepsionis punya percakapan dengan jawaban yang terisi', () => {
    const p = excursionParty()
    for (const key of [...NPC_PROFILES.map((x) => npcTalkKey(x.id)), 'sopir', 'resepsionis:zamzam', 'resepsionis:madinah']) {
      const t = talkFor(key, p, ctx())!
      expect(t).not.toBeNull()
      expect(t.options.length).toBeGreaterThanOrEqual(2)
      for (const s of [t.name, t.role, t.open, t.close, ...t.options.flatMap((o) => [o.q, o.a])]) { expect(s.length).toBeGreaterThan(3); expect(s).not.toContain('undefined'); expect(s).not.toContain('null') }
      expect(new Set(t.options.map((o) => o.q)).size).toBe(t.options.length)
    }
  })
  test('kunci yang tidak dikenal dan kunci percakapan misi lama tidak ditangani di sini', () => {
    const p = excursionParty()
    for (const key of ['npc:X99', 'resepsionis:lain', 'apa saja', ...Object.keys(TALKS), ...Object.keys(TL_TALKS), ...Object.keys(MW_TALKS), ...Object.keys(MIQAT_TALKS)]) expect(talkFor(key, p, ctx())).toBeNull()
  })
  test('titik bicara di dunia menunjuk percakapan yang ada', () => {
    const talks = HOTSPOTS.filter((h) => h.action.type === 'talk')
    expect(talks.length).toBe(3)
    for (const h of talks) expect(talkFor((h.action as { key: string }).key, excursionParty(), ctx())).not.toBeNull()
    expect(talks.map((h) => h.zone).sort()).toEqual(['bus', 'city', 'zlobby'])
  })
})

describe('percakapan jamaah mengikuti data rombongan yang sama', () => {
  test('nomor kursi sama dengan manifest, dan tiap jamaah menyebut nomor yang berbeda', () => {
    for (const j of NPC_JAMAAH) expect(seatLine(j.id)).toContain(`nomor ${seatOf(SEATS, j.id)} `)
    expect(new Set(NPC_JAMAAH.map((j) => seatOf(SEATS, j.id))).size).toBe(NPC_JAMAAH.length)
  })
  test('kamar dan teman sekamar sama dengan rooming list di layar check-in, termasuk pemain', () => {
    for (const hotel of ['madinah', 'zamzam'] as const) for (const female of [false, true]) for (const row of groupRooming(hotel, 'Anda', female)) for (const id of row.ids) {
      const line = roomLine(id, hotel, female)
      expect(line).toContain(`kamar ${row.room}`)
      for (const g of row.guests.filter((x) => x !== NPC_BY_ID[id].short)) expect(line).toContain(g)
      expect(line.includes('Anda')).toBe(!!row.mine)
    }
    expect(hotelForZone('zlobby')).toBe('zamzam'); expect(hotelForZone('city')).toBe('madinah'); expect(hotelForZone('birali')).toBe('madinah')
  })
  test('keadaan di perjalanan mengikuti profil: kursi roda, berjalan pelan, pendamping', () => {
    const chair = NPC_JAMAAH.find((j) => j.mobility === 'kursiRoda')!, slow = NPC_JAMAAH.find((j) => j.mobility === 'pelan')!
    expect(travelLine(chair.id)).toContain('kursi roda'); expect(travelLine(chair.id)).toContain(NPC_BY_ID[chair.companionId!].short)
    expect(travelLine(slow.id)).toContain('pelan')
    expect(travelLine(chair.companionId!)).toContain(`mendampingi ${chair.short}`)
    for (const j of NPC_JAMAAH.filter((x) => x.mobility === 'biasa' && !NPC_JAMAAH.some((y) => y.companionId === x.id))) { expect(travelLine(j.id)).not.toContain('kursi roda'); expect(travelLine(j.id)).not.toContain('mendampingi') }
  })
  test('kalimat pembuka mengikuti kegiatan sekarang', () => {
    const j = TRAVEL_GROUP.members[0]
    let p = excursionParty()
    expect(talkFor(npcTalkKey(j), p, ctx())!.open).toContain('menunggu di titik kumpul')
    p = kota(p, 'ikut', false)
    expect(talkFor(npcTalkKey(j), p, ctx())!.open).toContain('bendera Tour Leader')
    p = kota(p, 'naikbus', false, true)
    expect(talkFor(npcTalkKey(j), p, ctx())!.open).toContain('antre naik bus')
  })
  test('pertanyaan ihram hanya muncul setelah jamaah itu mulai bersiap, dan menyebut statusnya sendiri', () => {
    const j = TRAVEL_GROUP.members[0]
    expect(text(talkFor(npcTalkKey(j), partyForChapter('c2'), ctx())!)).not.toContain('ihram')
    const t = talkFor(npcTalkKey(j), partyForChapter('c6'), ctx({ zone: 'makkah' }))!
    expect(text(t)).toContain('berihram'); expect(text(t)).toContain('Tanya pembimbing')
  })
})

describe('percakapan petugas', () => {
  test('Tour Leader: titik kumpul dan siapa yang belum hadir sama dengan hitungan GroupDirector', () => {
    const tl = npcTalkKey(TRAVEL_GROUP.tourLeaderId), inc = INCIDENTS[0]
    let p = excursionParty()
    expect(text(talkFor(tl, p, ctx())!)).toContain(STOPS.lobi.name)
    expect(text(talkFor(tl, p, ctx())!)).toContain(`Lengkap, ${ROSTER.length - 1} orang`)
    // sampai Quba, berjalan kembali, satu jamaah tertinggal, rombongan menunggu di halte
    p = kota(kota(p, 'ikut', false), 'naikbus', false, true)
    for (let b = nextBoarders(p); b.length; b = nextBoarders(p)) p = seat(p, b)
    p = kota(kota(kota(departWithPlayer(p).party, 'naikbus', true), 'mutawwif', true, true), 'pulangbus', true)
    p = kota(trigger(p, inc, inc.s0), 'pulangbus', true, true)
    const t = text(talkFor(tl, p, ctx())!)
    expect(t).toContain(STOPS.halteQuba.name); expect(t).toContain(`Yang belum hadir: ${NPC_BY_ID[inc.npc].short}`)
    expect(talkFor(npcTalkKey(inc.npc), p, ctx())!.open).toContain('tertinggal')
  })
  test('mutawwif tidak memberi jawaban manasik sendiri: mengarahkan ke Tanya pembimbing', () => {
    const t = text(talkFor(npcTalkKey(TRAVEL_GROUP.mutawwifId), excursionParty(), ctx())!)
    expect(t).toContain('Tanya pembimbing'); expect(t).toContain('belum ditinjau')
  })
  test('resepsionis: kamar pemain dari data menginapnya; sebelum check-in diminta check-in', () => {
    const r = (stay: TalkCtx['stay'], hotel = 'zamzam') => talkFor(`resepsionis:${hotel}`, excursionParty(), ctx({ stay }))!.options[0].a
    expect(r(null)).toContain('belum check-in')
    const s = stayFor('zamzam', 'A', false)
    expect(r(s)).toContain(`Kamar Anda ${s.room}`); expect(r(s)).toContain(s.mates[0])
    // kartu hotel lain tidak dianggap check-in di hotel ini
    expect(r(s, 'madinah')).toContain('belum check-in')
  })
  test('pengemudi: jumlah kursi dan syarat berangkat sesuai manifest', () => {
    const t = text(talkFor('sopir', excursionParty(), ctx())!)
    expect(t).toContain(`${TRAVEL_GROUP.vehicle.seats} kursi`); expect(t).toContain(`${ROSTER.length + 1} orang`); expect(t).toContain('manifest lengkap')
  })
})

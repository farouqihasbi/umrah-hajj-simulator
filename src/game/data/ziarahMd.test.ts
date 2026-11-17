import { describe, expect, test } from 'bun:test'
import { KHA, KHA_SOLIDS, QIB, QIB_SOLIDS, type Box, type Pt } from '../config/madinahSites'
import { HOME } from '../config/madinah'
import { segmentHit } from '../config/rail'
import { stepView } from '../logic/mission'
import { TOPIC_PLAY, TOPIC_QUIZ } from '../logic/practice'
import { JAMAAH_MISSIONS } from '../logic/roles'
import { KB_BY_ID, REVIEW_LABEL, isOfficial } from './kb'
import { HOTSPOTS, NABAWI_STEPS, ZIARAH_MD_STEPS, ZONES, stepsFor } from './madinahMission'
import { ZIARAH_INTRO } from './ziarahIntro'
import { BAQI_TO_HALTE, MD_GUIDE, MD_HISTORY, TO_BAQI } from './ziarahMd'
import { MK_GUIDE, MK_SITES, ZIARAH_MK_STEPS } from './ziarahMk'

const LABEL = REVIEW_LABEL.BELUM_DITINJAU

describe('pengantar mutawwif di awal misi ziarah sejarah (modul 3 dan 4)', () => {
  test('kedua misi dibuka dengan langkah pengantar mutawwif yang sama', () => {
    for (const steps of [ZIARAH_MK_STEPS, ZIARAH_MD_STEPS]) {
      expect(steps[0]).toMatchObject({ id: 'pengantar', kind: 'interact', prompt: 'Dengarkan pengantar mutawwif' })
      expect(steps[0].card).toBe(ZIARAH_INTRO)
      expect(steps.filter((s) => s.id === 'pengantar').length).toBe(1)
    }
    expect(ZIARAH_MK_STEPS[0].zone).toBe('makkah'); expect(ZIARAH_MD_STEPS[0].zone).toBe('city')
  })
  test('isinya diambil dari knowledge base, menyatakan wisata sejarah dan bukan bagian dari ibadah umrah, dan ditandai belum ditinjau', () => {
    const t = KB_BY_ID.ziarahSejarah
    expect(ZIARAH_INTRO.body.startsWith(`${t.summary} ${t.points[0]}`)).toBe(true)
    expect(t.summary).toContain('wisata sejarah'); expect(t.summary).toContain('bukan bagian dari ibadah umrah')
    expect(ZIARAH_INTRO.body).toContain(LABEL); expect(ZIARAH_INTRO.body).toContain('bukan rujukan resmi')
    expect(t.review).toBe('BELUM_DITINJAU'); expect(isOfficial(t)).toBe(false)
    expect(TOPIC_QUIZ.ziarahSejarah.length).toBeGreaterThanOrEqual(2); expect(TOPIC_PLAY.ziarahSejarah.mode).toBe('ziarahMd')
  })
  test('mutawwif berdiri di dekat titik interaksi pengantar', () => {
    for (const [g, s] of [[MK_GUIDE, ZIARAH_MK_STEPS[0]], [MD_GUIDE, ZIARAH_MD_STEPS[0]]] as const) {
      const d = Math.hypot(g[0] - s.route[0][0], g[1] - s.route[0][1])
      expect(d).toBeGreaterThan(1); expect(d).toBeLessThan(3)
    }
    // di lobi hotel Madinah: di dalam lobi
    expect(MD_GUIDE[0]).toBeGreaterThan(HOME.x0 + 1); expect(MD_GUIDE[0]).toBeLessThan(HOME.x1 - 1); expect(MD_GUIDE[1]).toBeGreaterThan(HOME.z0 + 1); expect(MD_GUIDE[1]).toBeLessThan(HOME.z1 - 1)
  })
})

describe('ziarah sejarah Madinah terpandu: misi', () => {
  test('terdaftar sebagai misi; urutan Baqi\' → Qiblatain → Khandaq → hotel', () => {
    expect(stepsFor('ziarahMd')).toBe(ZIARAH_MD_STEPS)
    expect(JAMAAH_MISSIONS.some((m) => m.mode === 'ziarahMd')).toBe(true)
    expect(new Set(ZIARAH_MD_STEPS.map((s) => s.id)).size).toBe(ZIARAH_MD_STEPS.length)
    const zones = ZIARAH_MD_STEPS.map((s) => s.zone).filter((z, i, a) => z !== a[i - 1])
    expect(zones).toEqual(['city', 'qiblatain', 'khandaq', 'city'])
    const ids = ZIARAH_MD_STEPS.map((s) => s.id)
    expect(ids.indexOf('baqi')).toBeLessThan(ids.indexOf('qibpapan')); expect(ids.indexOf('qibpapan')).toBeLessThan(ids.indexOf('khapapan'))
  })
  test('Baqi\' memakai langkah yang SAMA dengan misi Masjid Nabawi: lokasi, kartu, dan aturan untuk karakter perempuan', () => {
    const nb = NABAWI_STEPS.find((s) => s.id === 'baqi')!, md = ZIARAH_MD_STEPS.find((s) => s.id === 'baqi')!
    expect(md).toBe(nb)
    expect(stepView(md, true).text).toContain('pagar luar'); expect(stepView(md, true).card!.body).toContain('dari luar pagar')
    expect(stepView(md, false).text).toContain("pintu Pemakaman Baqi'")
    // tidak ada langkah atau titik interaksi Baqi' lain di misi ini
    expect(ZIARAH_MD_STEPS.filter((s) => /baqi/i.test(s.id)).map((s) => s.id)).toEqual(['kebaqi', 'baqi'])
    expect(ZIARAH_MD_STEPS.find((s) => s.id === 'kebaqi')!.card).toBeUndefined()
  })
  test('jalan ke Baqi\' dan ke halte memakai titik rute pulang misi Masjid Nabawi (sudah teruji di dunia)', () => {
    const back = NABAWI_STEPS.find((s) => s.id === 'pulangnb')!.route
    // urutannya kebalikan rute pulang itu
    expect(TO_BAQI.slice(1)).toEqual([...back].reverse().slice(1, 6))
    for (const p of [...TO_BAQI.slice(1), ...BAQI_TO_HALTE]) expect(back.some((q) => q[0] === p[0] && q[1] === p[1])).toBe(true)
    expect(TO_BAQI[TO_BAQI.length - 1]).toEqual([240, 6]); expect(BAQI_TO_HALTE[0]).toEqual([320, 6])
  })
  test('semua isi sejarah ditandai belum ditinjau: kartu langkah, papan sejarah, dan kartu modul 3', () => {
    const history = ZIARAH_MD_STEPS.filter((s) => ['qibpapan', 'qibkiblat', 'khapapan', 'khaparit', 'khafath'].includes(s.id))
    expect(history.length).toBe(5)
    for (const s of history) expect(s.card!.body).toContain(LABEL)
    for (const h of HOTSPOTS.filter((x) => x.id === 'papan-qiblatain' || x.id === 'papan-khandaq')) expect((h.action as { body: string }).body).toContain(LABEL)
    for (const text of Object.values(MD_HISTORY)) expect(history.some((s) => s.card!.body.includes(text))).toBe(true)
    // modul 3: kartu papan dan kartu gua
    for (const s of ZIARAH_MK_STEPS.filter((x) => /papan$|gua$/.test(x.id))) expect(s.card!.body).toContain(LABEL)
    for (const h of HOTSPOTS.filter((x) => x.id.startsWith('papan-jabal'))) expect((h.action as { body: string }).body).toContain(LABEL)
    expect(MK_SITES.length).toBe(2)
  })
  test('isi sejarah: perpindahan kiblat dan arah yang berbalik; Khandaq tahun 5 H, usul Salman Al-Farisi, parit asli tidak tersisa', () => {
    expect(MD_HISTORY.qiblatain).toContain('Baitul Maqdis'); expect(MD_HISTORY.qiblatain).toContain("Ka'bah"); expect(MD_HISTORY.qiblatain).toContain('utara'); expect(MD_HISTORY.qiblatain).toContain('selatan')
    expect(MD_HISTORY.khandaq).toContain('tahun 5 H'); expect(MD_HISTORY.khandaq).toContain('Salman Al-Farisi')
    expect(MD_HISTORY.parit).toContain('sudah tidak tersisa'); expect(MD_HISTORY.kiblat).toContain('bukan benda yang ada di masjid sebenarnya')
  })
})

describe('ziarah sejarah Madinah terpandu: tata ruang Qiblatain dan Khandaq', () => {
  const walk = (zone: 'qiblatain' | 'khandaq'): Pt[] => [ZONES[zone].spawn, ...ZIARAH_MD_STEPS.filter((s) => s.zone === zone).flatMap((s) => s.route)]
  const clear = (pts: Pt[], solids: Box[]) => { for (let i = 1; i < pts.length; i++) expect(segmentHit(pts[i - 1], pts[i], solids)).toBeNull() }
  test('lintasan langkah tidak menembus masjid atau papan, dan berakhir di dekat halte', () => {
    clear(walk('qiblatain'), QIB_SOLIDS); clear(walk('khandaq'), KHA_SOLIDS)
    for (const z of ['qiblatain', 'khandaq'] as const) { const pts = walk(z), last = pts[pts.length - 1], bus = ZONES[z].bus!; expect(Math.hypot(last[0] - bus[0], last[1] - bus[1])).toBeLessThan(5) }
  })
  test('lintasan misi rombongan yang lama di kedua kawasan tetap bebas dari papan baru', () => {
    const old: Pt[] = [[0, 112], [0, 60], [0, 14]]
    clear(old, [QIB_SOLIDS[1]]); clear(old, [KHA_SOLIDS[1]])
  })
  test('penanda kiblat: lama di barat dan sekarang di timur halaman, titik pandang di antaranya, semuanya di depan masjid', () => {
    expect(QIB.oldQibla[0]).toBeLessThan(0); expect(QIB.newQibla[0]).toBeGreaterThan(0)
    expect(QIB.view[0]).toBe(0)
    for (const p of [QIB.oldQibla, QIB.newQibla, QIB.view, QIB.board, QIB.guide]) expect(p[1]).toBeGreaterThan(QIB.mosque[1] + QIB.mosque[3] / 2 + 3)
  })
  test('garis parit melintang di selatan masjid; mutawwif berdiri di samping papan dan dekat titik dengar', () => {
    expect(KHA.trench.z - KHA.trench.w / 2).toBeGreaterThan(KHA.mosque[1] + KHA.mosque[3] / 2 + 5)
    expect(KHA.trench.x1 - KHA.trench.x0).toBeGreaterThan(100)
    for (const s of [QIB, KHA]) {
      expect(Math.hypot(s.guide[0] - s.listen[0], s.guide[1] - s.listen[1])).toBeLessThan(3.5)
      expect(Math.hypot(s.guide[0] - s.board[0], s.guide[1] - s.board[1])).toBeLessThan(5)
      expect(segmentHit(s.guide, s.guide, [[s.board[0], s.board[1], 0.4, 4]], 0.3)).toBeNull()
    }
  })
})

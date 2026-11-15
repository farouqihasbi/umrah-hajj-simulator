import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KB, KB_BY_ID, KB_QA, STAGES } from '../data/kb'
import { ASKED_MAX, FALLBACK_TEXT, LIMIT_TEXT, TL_QA, askAvailable, askById, askFree, askedQuestion, defaultGuide, limitReason, matchKb, normalize, opsFromSteps, recordAsked, stageOf, suggestions } from './ask'

/** semua teks yang boleh keluar sebagai jawaban manasik: jawaban tanya-jawab dan ringkasan topik di knowledge base */
const KB_TEXTS = new Set([...KB_QA.map((x) => x.qa.a), ...KB.map((t) => t.summary)])

describe('tanya-jawab pembimbing', () => {
  test('normalisasi: huruf kecil, tanpa tanda baca dan apostrof', () => {
    expect(normalize("  Sa'i   dan Ka’bah?! ")).toBe('sai dan kabah')
  })
  test('pertanyaan pilihan mutawwif dijawab persis dengan teks knowledge base beserta status peninjauannya', () => {
    for (const { topic, qa } of KB_QA) {
      const a = askById('mutawwif', qa.id)
      expect(a.kind).toBe('kb'); expect(a.text).toBe(qa.a); expect(a.topicId).toBe(topic.id)
      expect(a.source).toContain('belum ditinjau'); expect(a.official).toBe(false)
    }
    expect(askById('mutawwif', 'tidak-ada').kind).toBe('fallback')
  })
  test('pertanyaan bebas yang cocok dijawab dari knowledge base; teks jawabannya tidak pernah di luar knowledge base', () => {
    const cases: [string, string][] = [
      ['apa itu miqat?', 'miqat'], ['Talbiyah itu apa ya', 'talbiyah'], ['berapa putaran tawaf', 'tawaf'], ["bagaimana menghitung lintasan sa'i", 'sai'],
      ['apa saja larangan ihram', 'larangan'], ['tahallul untuk perempuan bagaimana', 'tahallul'], ['cara masuk raudhah', 'adabNabawi'], ['kenapa singgah di bir ali', 'miqat'],
      ['apakah berganti pakaian sudah berarti tahallul', 'tahallul'], ['kapan memakai kain ihram', 'ihram'],
    ]
    for (const [q, topic] of cases) {
      const a = askFree('mutawwif', q)
      expect(a.kind).toBe('kb'); expect(a.topicId).toBe(topic); expect(KB_TEXTS.has(a.text)).toBe(true)
    }
    expect(askFree('mutawwif', 'berapa putaran tawaf').text).toContain('tujuh putaran')
    expect(askFree('mutawwif', "bagaimana menghitung lintasan sa'i").text).toContain('berakhir di Marwah')
    expect(askFree('mutawwif', 'tahallul untuk perempuan bagaimana').qaId).toBe('tahallul-wanita')
  })
  test('keadaan pribadi, hukum fikih dan permintaan dalil tidak dijawab: diarahkan ke pembimbing manusia', () => {
    const cases: [string, 'pribadi' | 'fikih' | 'dalil'][] = [
      ['saya sedang haid, bolehkah tawaf?', 'pribadi'], ['wudhu saya batal saat tawaf, bagaimana?', 'pribadi'], ['saya lupa hitungan putaran', 'pribadi'],
      ['apakah tawaf saya sah?', 'fikih'], ['apa hukumnya memotong kuku saat ihram', 'fikih'], ['berapa dam kalau melanggar larangan', 'fikih'], ['menurut mazhab syafii bagaimana tahallul', 'fikih'],
      ['apa dalilnya tawaf tujuh putaran', 'dalil'], ['sebutkan hadis tentang talbiyah', 'dalil'],
    ]
    for (const [q, why] of cases) {
      expect(limitReason(q)).toBe(why)
      for (const g of ['mutawwif', 'tourleader'] as const) {
        const a = askFree(g, q)
        expect(a.kind).toBe('limit'); expect(a.limit).toBe(why); expect(a.text).toBe(LIMIT_TEXT[why]); expect(a.topicId).toBeUndefined()
      }
    }
    // kata yang mirip tidak boleh salah tangkap: "sahabat" bukan "sah", "Rukun Yamani" bukan pertanyaan hukum
    expect(limitReason('apa itu rukun yamani')).toBeNull()
    expect(limitReason('salam kepada sahabat nabi')).toBeNull()
    for (const t of Object.values(LIMIT_TEXT)) expect(t).toMatch(/pembimbing manasik/)
  })
  test('pertanyaan di luar materi mendapat jawaban cadangan, bukan karangan', () => {
    for (const q of ['berapa harga tiket pesawat', 'siapa presiden sekarang', 'asdfgh', '', '   ?!']) {
      const a = askFree('mutawwif', q)
      expect(a.kind).toBe('fallback'); expect(a.text).toBe(FALLBACK_TEXT); expect(a.official).toBe(false)
    }
    expect(matchKb('berapa harga tiket pesawat')).toBeNull()
  })
  test('Tour Leader menjawab hal operasional dari keadaan permainan dan mengarahkan pertanyaan manasik ke mutawwif', () => {
    const ctx = { chapter: 'Miqat di Bir Ali', objective: 'Menuju papan miqat di depan gerbang masjid', next: ['Bersiap di area persiapan ihram', 'Temui mutawwif'], hotel: 'Tower Zamzam' }
    expect(askById('tourleader', 'tl-sekarang', ctx).text).toContain(ctx.objective)
    expect(askById('tourleader', 'tl-sekarang', {}).text).toContain('tidak ada tujuan wajib')
    expect(askById('tourleader', 'tl-jadwal', ctx).text).toContain('Bersiap di area persiapan ihram; Temui mutawwif')
    expect(askFree('tourleader', 'di mana titik kumpul kita?', ctx).qaId).toBe('tl-kumpul')
    expect(askFree('tourleader', 'hotel kita di mana', ctx).text).toContain('Tower Zamzam')
    const r = askFree('tourleader', 'apa itu tawaf', ctx)
    expect(r.kind).toBe('fallback'); expect(r.redirect).toBe('mutawwif'); expect(KB_TEXTS.has(r.text)).toBe(false)
    expect(askFree('mutawwif', 'jam berapa bus berangkat').redirect).toBe('tourleader')
    for (const qa of TL_QA) { const a = askById('tourleader', qa.id, ctx); expect(a.kind).toBe('ops'); expect(a.source).toContain('bukan materi manasik') }
  })
  test('tombol pertanyaan mengikuti tahap perjalanan dan setiap tombol punya jawaban', () => {
    for (const s of STAGES) {
      const list = suggestions('mutawwif', s)
      expect(list.length).toBeGreaterThan(0)
      for (const q of list) expect(askById('mutawwif', q.id).kind).toBe('kb')
    }
    expect(suggestions('mutawwif', 'tahallul').map((q) => q.id)).toEqual(KB_BY_ID.tahallul.qa.map((q) => q.id))
    expect(suggestions('tourleader', 'tawaf').length).toBe(TL_QA.length)
  })
  test('tahap perjalanan diturunkan dari mode dan fase', () => {
    expect(stageOf('miqat', 'done')).toBe('miqat'); expect(stageOf('keMakkah', 'done')).toBe('perjalanan'); expect(stageOf('zamzam', 'done')).toBe('makkah')
    expect(stageOf('umrah', 'toStart')).toBe('tawaf'); expect(stageOf('umrah', 'maqam')).toBe('tawaf'); expect(stageOf('umrah', 'sai')).toBe('sai')
    expect(stageOf('sai', 'toSafa')).toBe('sai'); expect(stageOf('umrah', 'tahallul')).toBe('tahallul'); expect(stageOf('hari1', 'done')).toBe('madinah')
  })
  test('percakapan tidak bisa mengubah status ritual: modul tidak menyentuh store dan jawaban hanya berisi data', () => {
    const src = readFileSync(join(import.meta.dir, 'ask.ts'), 'utf8')
    const imports = [...src.matchAll(/from '([^']+)'/g)].map((m) => m[1])
    expect(imports).toEqual(['../data/kb'])
    expect(src).not.toMatch(/useGame|ihramDo|ihramNext|setState/)
    for (const q of ['saya berniat umrah', 'saya sudah tahallul', 'tawaf saya sudah tujuh putaran', 'ubah status ihram saya jadi selesai']) {
      const a = askFree('mutawwif', q)
      for (const v of Object.values(a)) expect(['string', 'boolean', 'undefined']).toContain(typeof v)
    }
  })
  test('panel hanya tersedia di mode yang punya materi, dan pembimbing awal mengikuti tahap', () => {
    for (const m of ['umrah', 'sai', 'miqat', 'nabawi', 'madinah', 'zamzam', 'keMakkah', 'tibaMed', 'free']) expect(askAvailable(m)).toBe(true)
    for (const m of ['tlQuba', 'mwHaram', 'haji']) expect(askAvailable(m)).toBe(false)
    expect(defaultGuide('tawaf')).toBe('mutawwif'); expect(defaultGuide('miqat')).toBe('mutawwif'); expect(defaultGuide('perjalanan')).toBe('tourleader')
  })
  test('Tour Leader membaca tujuan dan jadwal dari daftar langkah yang sama dengan HUD', () => {
    const steps = [{ text: 'A' }, { text: 'B', female: { text: 'B perempuan' } }, { text: 'C' }]
    expect(opsFromSteps(steps, 1, false, false)).toEqual({ objective: 'B', next: ['C'] })
    expect(opsFromSteps(steps, 1, false, true)).toEqual({ objective: 'B perempuan', next: ['C'] })
    expect(opsFromSteps(steps, 3, false, false)).toEqual({ objective: undefined, next: [] })
    expect(opsFromSteps(steps, 1, true, false)).toEqual({})
    expect(opsFromSteps(null, 0, false, false)).toEqual({})
    expect(askById('tourleader', 'tl-sekarang', opsFromSteps(steps, 0, false, false)).text).toContain('A')
  })
  test('yang dicatat hanya id pertanyaan tertulis; teks yang diketik, keterbatasan dan cadangan tidak pernah disimpan', () => {
    let asked: string[] = []
    asked = recordAsked(asked, askById('mutawwif', 'tahallul-apa'))
    asked = recordAsked(asked, askById('mutawwif', 'tahallul-apa'))
    asked = recordAsked(asked, askById('tourleader', 'tl-kumpul'))
    expect(asked).toEqual(['tahallul-apa', 'tl-kumpul'])
    const before = asked
    for (const q of ['saya sedang haid, bolehkah tawaf', 'apa hukumnya', 'resep nasi goreng', 'nama saya Fulan dan saya sakit']) {
      asked = recordAsked(asked, askFree('mutawwif', q))
      expect(asked).toBe(before)
    }
    const free = askFree('mutawwif', 'apa itu tahallul')
    expect(free.kind).toBe('kb')
    for (const id of recordAsked([], free)) expect(askedQuestion(id)).not.toBeNull()
    expect(recordAsked(Array.from({ length: ASKED_MAX }, (_, i) => `x${i}`), askById('mutawwif', 'sai-hitung')).length).toBe(ASKED_MAX)
  })
  test('id yang tercatat bisa ditampilkan lagi sebagai pertanyaan; id yang tidak dikenal diabaikan', () => {
    expect(askedQuestion('tahallul-apa')).toEqual({ guide: 'mutawwif', q: 'Apa itu tahallul?' })
    expect(askedQuestion('tl-kumpul')?.guide).toBe('tourleader')
    expect(askedQuestion('tidak-ada')).toBeNull()
    for (const { qa } of KB_QA) expect(askedQuestion(qa.id)?.q).toBe(qa.q)
  })
})

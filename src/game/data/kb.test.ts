import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DUAS } from './duas'
import { KB, KB_BY_ID, KB_QA, REVIEW_LABEL, STAGES, isOfficial, sourceLine, topicRefs, topicsForStage, type KbTopic } from './kb'

const REQUIRED = ['miqat', 'ihram', 'talbiyah', 'larangan', 'tawaf', 'sai', 'tahallul', 'adabHaram', 'adabNabawi', 'ziarahSejarah']

describe('knowledge base manasik', () => {
  test('memuat sepuluh topik yang diminta (sembilan manasik dan ziarah sejarah), tanpa id ganda', () => {
    expect(KB.map((t) => t.id).sort()).toEqual([...REQUIRED].sort())
    expect(Object.keys(KB_BY_ID).length).toBe(KB.length)
    const qaIds = KB_QA.map((x) => x.qa.id)
    expect(new Set(qaIds).size).toBe(qaIds.length)
  })
  test('tiap topik lengkap: konteks, ringkasan, tahap, tanggal revisi, kata kunci, tanya-jawab', () => {
    for (const t of KB) {
      expect(t.topic.length).toBeGreaterThan(2)
      expect(t.context.length).toBeGreaterThan(10)
      expect(t.summary.length).toBeGreaterThan(20)
      expect(t.points.length).toBeGreaterThan(0)
      expect(t.stages.length).toBeGreaterThan(0)
      for (const s of t.stages) expect(STAGES).toContain(s)
      expect(t.revised).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(t.keywords.length).toBeGreaterThan(0)
      for (const k of t.keywords) expect(k).toBe(k.toLowerCase())
      expect(t.qa.length).toBeGreaterThan(0)
      for (const q of t.qa) { expect(q.q.endsWith('?')).toBe(true); expect(q.a.length).toBeGreaterThan(20) }
    }
  })
  test('setiap tahap perjalanan punya paling sedikit satu topik', () => {
    for (const s of STAGES) expect(topicsForStage(s).length).toBeGreaterThan(0)
  })
  test('semua topik masih BELUM_DITINJAU dan tidak ada yang tampil sebagai rujukan resmi', () => {
    // status hanya diubah oleh peninjau manusia; bila ia mengubahnya, uji ini diperbarui bersama perubahan itu
    for (const t of KB) {
      expect(t.review).toBe('BELUM_DITINJAU')
      expect(t.reviewer).toBeUndefined()
      expect(isOfficial(t)).toBe(false)
      expect(sourceLine(t)).toContain(REVIEW_LABEL.BELUM_DITINJAU)
    }
  })
  test('topik baru resmi bila berstatus DITINJAU dan nama peninjau tercatat', () => {
    const t: KbTopic = { ...KB[0], review: 'DITINJAU' }
    expect(isOfficial(t)).toBe(false)
    expect(isOfficial({ ...t, reviewer: '  ' })).toBe(false)
    expect(isOfficial({ ...t, reviewer: 'Ustadz Contoh' })).toBe(true)
    expect(sourceLine({ ...t, reviewer: 'Ustadz Contoh' })).toContain('sudah ditinjau oleh Ustadz Contoh')
  })
  test('bacaan yang ditunjuk ada di buku doa, dan rujukan topik hanya berasal dari buku doa', () => {
    for (const t of KB) {
      for (const id of t.duas) expect(DUAS[id]).toBeDefined()
      const allowed = t.duas.map((id) => DUAS[id].source)
      for (const r of topicRefs(t)) expect(allowed).toContain(r)
    }
    expect(topicRefs(KB_BY_ID.larangan)).toEqual([])
    expect(topicRefs(KB_BY_ID.talbiyah)).toEqual([DUAS.talbiyah.source])
  })
  test('berkas knowledge base tidak memuat teks Arab selain shalawat singkat, dan tidak mengutip nomor hadis atau ayat', () => {
    const src = readFileSync(join(import.meta.dir, 'kb.ts'), 'utf8')
    // satu-satunya huruf Arab yang boleh: ligatur shalawat ﷺ (U+FDFA), sama seperti di teks misi yang sudah ada
    expect(src.replace(/ﷺ/g, '')).not.toMatch(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/)
    expect(src).not.toMatch(/HR\.|QS\.|no\. \d/)
  })
  test('lintasan sa\'i: materi menyebut tujuh lintasan yang berakhir di Marwah; tawaf: tujuh putaran di luar Hijir Ismail', () => {
    const sai = [KB_BY_ID.sai.summary, ...KB_BY_ID.sai.points].join(' ')
    expect(sai).toContain('tujuh lintasan'); expect(sai).toContain('berakhir di Marwah')
    const tawaf = [KB_BY_ID.tawaf.summary, ...KB_BY_ID.tawaf.points].join(' ')
    expect(tawaf).toContain('tujuh putaran'); expect(tawaf).toContain('di luar dindingnya')
    expect(tawaf).toContain('Tidak ada bacaan wajib khusus untuk tiap putaran')
  })
})

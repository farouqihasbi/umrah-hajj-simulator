import { KB_BY_ID, REVIEW_LABEL, isOfficial } from '../data/kb'
import { GUIDE_NAME, askedQuestion } from './ask'
import { NOTES_MAX } from './journey'
import { STORY, currentStory, storyProgress, storyStatus, topicsReached, type StoryInput, type StoryStatus } from './story'

/**
 * Jurnal perjalanan dan penanda bab di HUD (fungsi murni).
 *
 * Jurnal hanya MEMBACA keadaan yang sudah tersimpan (progres bab, topik yang dipahami, pertanyaan yang pernah diajukan)
 * dan menyimpan catatan pribadi pemain. Ini catatan belajar, bukan nilai ibadah, dan tidak mengubah status ritual.
 */
export const STORY_STATUS_LABEL: Record<StoryStatus, string> = { LOCKED: 'terkunci', AVAILABLE: 'terbuka', ACTIVE: 'sedang dijalani', COMPLETED: 'selesai' }

export interface JournalRow { id: string; no: number; title: string; location: string; status: StoryStatus; objectives: string[]; completion: string }
/** ke-13 bab cerita beserta statusnya, urut */
export const journalRows = (s: StoryInput): JournalRow[] =>
  STORY.map((ch, i) => ({ id: ch.id, no: i + 1, title: ch.title, location: ch.location, status: storyStatus(ch, s), objectives: ch.objectives, completion: ch.completion }))

export interface JournalTopic { id: string; topic: string; summary: string; learned: boolean; review: string; official: boolean }
/** topik knowledge base dari bab yang sudah selesai atau sedang dijalani; `learned` = soal pemahamannya pernah lulus */
export const journalTopics = (s: StoryInput, learned: string[]): JournalTopic[] =>
  topicsReached(s).filter((id) => id in KB_BY_ID).map((id) => {
    const t = KB_BY_ID[id]
    return { id, topic: t.topic, summary: t.summary, learned: learned.includes(id), review: REVIEW_LABEL[t.review], official: isOfficial(t) }
  })

export interface JournalAsked { id: string; guide: string; q: string }
/** pertanyaan yang pernah diajukan, terbaru di atas; id yang sudah tidak ada di permainan dilewati */
export const journalAsked = (asked: string[]): JournalAsked[] =>
  [...asked].reverse().flatMap((id) => { const a = askedQuestion(id); return a ? [{ id, guide: GUIDE_NAME[a.guide], q: a.q }] : [] })

export interface HudChapter { id: string; no: number; total: number; title: string }
/** bab cerita yang sedang dijalani untuk penanda di HUD; null di luar perjalanan berbab */
export function hudChapter(s: StoryInput): HudChapter | null {
  const ch = currentStory(s)
  return ch ? { id: ch.id, no: STORY.indexOf(ch) + 1, total: STORY.length, title: ch.title } : null
}

export interface JournalSummary { done: number; total: number; learned: number; topics: number; asked: number }
export function journalSummary(s: StoryInput, learned: string[], asked: string[]): JournalSummary {
  const p = storyProgress(s)
  return { ...p, learned: learned.filter((id) => id in KB_BY_ID).length, topics: Object.keys(KB_BY_ID).length, asked: journalAsked(asked).length }
}

/** catatan pribadi dibatasi panjangnya (sama dengan batas di migrasi simpanan) */
export const clampNotes = (text: string): string => text.slice(0, NOTES_MAX)
export { NOTES_MAX }

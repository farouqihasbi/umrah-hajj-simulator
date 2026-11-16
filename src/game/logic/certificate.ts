// Sertifikat latihan manasik umrah (tanpa rendering).
// Sertifikat hanya tanda selesai latihan di simulator, bukan bukti pelaksanaan ibadah.
import { TOTAL_TRIPS } from './sai'
import { TOTAL_LAPS } from './tawaf'

export interface Certificate {
  /** nama yang diketik pemain; boleh kosong sampai diisi */
  name: string
  /** tanggal selesai, ISO yyyy-mm-dd (waktu perangkat) */
  date: string
  /** nomor acak dari perangkat; tidak tercatat di server mana pun */
  no: string
}

/** rangkaian yang harus selesai, sesuai urutan misi umrah di simulator */
export const RITES = [
  `Tawaf ${TOTAL_LAPS} putaran mengelilingi Ka'bah`,
  'Shalat dua rakaat di belakang Maqam Ibrahim',
  'Minum air Zamzam',
  `Sa'i ${TOTAL_TRIPS} lintasan antara Safa dan Marwah`,
  'Tahallul',
]

/** sertifikat hanya untuk alur umrah lengkap: latihan sa'i saja atau mode jelajah tidak dihitung */
export const earned = (mode: string, tawaf: { laps: number; done: boolean }, sai: { trips: number; done: boolean }): boolean =>
  (mode === 'umrah' || mode === 'jelajah') && tawaf.done && tawaf.laps >= TOTAL_LAPS && sai.done && sai.trips >= TOTAL_TRIPS

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function newCertificate(now: Date = new Date(), rnd: () => number = Math.random, name = ''): Certificate {
  const date = isoDate(now)
  const code = Array.from({ length: 5 }, () => ALPHA[Math.floor(rnd() * ALPHA.length) % ALPHA.length]).join('')
  return { name, date, no: `MNS-${date.replace(/-/g, '')}-${code}` }
}

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
/** "2026-11-14" → "14 November 2026" */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[(m || 1) - 1]} ${y}`
}

/** nama yang aman dicetak: rapikan spasi, batasi panjang */
export const cleanName = (s: string): string => s.replace(/\s+/g, ' ').trim().slice(0, 48)

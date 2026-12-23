import { beforeEach, describe, expect, test } from 'bun:test'
import { HIJR, KAABA, MASAA, MASAA_MID_X, fromMasaa, kaabaToWorld } from '../config/world'
import { newSai } from '../logic/sai'
import { newTawaf } from '../logic/tawaf'
import { ritualTick, type RitualLive } from './ritual'
import { useGame } from './store'

// Jamaah berjalan langkah demi langkah di dunia permainan, lewat aturan yang sama dengan pengendali pemain dan tombol yang sama dengan layar.
const g = () => useGame.getState()
const nanti = () => new Promise((r) => setTimeout(r, 5))
type P = [number, number]
let live: RitualLive, at: P, frame = 0, tutup: string[] = []
const manual = () => g().mode === 'free' || g().run.learn === 'latihan'
const baru = () => { live = { tawaf: g().tawaf, sai: g().sai, atMarwah: false } }
/** satu frame di titik ini; panel kesalahan yang muncul dicatat lalu ditutup seperti menekan "Saya mengerti" */
function langkah(p: P) {
  at = p
  ritualTick(live, p[0], p[1], 1 / 30, manual(), ++frame % 8 === 0)
  g().set({ mm: [p[0], p[1], 0] })
  if (g().mistake) { tutup.push(g().mistake!); g().set({ mistake: null }) }
}
/** jalan lurus lewat titik-titik dunia, 10 cm per frame */
function jalan(...pts: P[]) {
  for (const b of pts) { const a = at, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let k = 1; k <= n; k++) langkah([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]) }
}
const K = (x: number, z: number): P => kaabaToWorld(x, z) as P
const S: P = [9 * (KAABA.sizeX / KAABA.sizeZ), 9], GAP = -(KAABA.sizeZ / 2 + HIJR.gap / 2)
const luar = () => jalan(K(9, 0), K(9, -10), K(0, -18), K(-9, -10), K(-9, 0), K(-9, 9), K(0, 9), K(...S), K(9, 7.5))
const tembusHijir = () => jalan(K(9, 0), K(9, GAP), K(0, GAP - 2), K(-9, GAP), K(-9, 0), K(-9, 9), K(0, 9), K(...S), K(9, 7.5))
const safa: P = fromMasaa(MASAA_MID_X, MASAA.safaZ) as P, marwah: P = fromMasaa(MASAA_MID_X, MASAA.marwahZ) as P
const keHajar = () => { at = K(...S); langkah(at) }
/** Maqam Ibrahim dan Zamzam lewat tombol interaksi, lalu berjalan ke Mas'a */
function maqamZamzam() {
  expect(g().phase).toBe('maqam'); g().set({ near: true }); g().interact()
  expect(g().phase).toBe('zamzam'); g().set({ near: true }); g().interact()
  expect(g().phase).toBe('toSafa')
}
async function miqatSampaiMataf(learn: 'belajar' | 'latihan') {
  g().startUmrah(learn)
  g().ihramDo('startPrep'); g().ihramDo('ready'); g().ihramDo('niat')
  for (let i = 0; i < 2; i++) { g().set({ mission: { ...g().mission, done: true } }); g().missionDone(); await nanti() }
  expect([g().mode, g().phase, g().ihram]).toEqual(['umrah', 'toStart', 'UMRAH_IN_PROGRESS'])
  baru()
}
function tahallul() {
  expect([g().screen, g().phase]).toEqual(['tahallul', 'tahallul'])
  g().doTahallul()
  expect([g().screen, g().phase]).toEqual(['complete', 'done'])
  expect(g().ihram).not.toBe('UMRAH_IN_PROGRESS')
}

beforeEach(() => { useGame.setState({ gender: 'pria' }); tutup = []; frame = 0; live = { tawaf: newTawaf(), sai: newSai(), atMarwah: false } })
describe('umrah dijalani dari miqat sampai tahallul', () => {
  test('Mode Belajar tanpa kesalahan: tujuh putaran, tujuh lintasan, selesai di Marwah', async () => {
    await miqatSampaiMataf('belajar'); keHajar(); expect(g().phase).toBe('tawaf')
    for (let i = 1; i <= 7; i++) { expect(g().screen).toBe('playing'); luar(); expect(g().tawaf.laps).toBe(i) }
    expect(g().screen).toBe('tawafDone'); g().continueAfterTawaf(); maqamZamzam()
    at = safa; langkah(safa); expect(g().phase).toBe('sai')
    for (let i = 1; i <= 7; i++) { jalan(i % 2 ? marwah : safa); expect(g().sai.trips).toBe(i) }
    tahallul()
    expect(tutup).toEqual([]); expect(g().run.mistakes).toEqual({})
  })

  test('Mode Belajar: putaran kurang, lewat dalam Hijir Ismail, dan sa\'i mulai dari Marwah tidak lolos', async () => {
    await miqatSampaiMataf('belajar'); keHajar()
    for (let i = 0; i < 6; i++) luar()
    // putaran kurang: enam putaran belum membuka tahap berikutnya
    expect([g().tawaf.laps, g().screen, g().phase]).toEqual([6, 'playing', 'tawaf'])
    // putaran ketujuh memotong lewat Hijir: dijelaskan dan tidak dihitung
    tembusHijir()
    expect(tutup).toEqual(['hijir']); expect([g().tawaf.laps, g().phase]).toEqual([6, 'tawaf'])
    luar(); expect([g().tawaf.laps, g().screen]).toEqual([7, 'tawafDone'])
    g().continueAfterTawaf(); maqamZamzam()
    // sa'i dari Marwah: dijelaskan, dan perjalanan Marwah ke Safa tidak dihitung sebagai lintasan
    at = marwah; langkah(marwah)
    expect(tutup).toEqual(['hijir', 'mulaiMarwah']); expect(g().phase).toBe('toSafa')
    jalan(safa); expect([g().phase, g().sai.trips]).toEqual(['sai', 0])
    for (let i = 1; i <= 7; i++) jalan(i % 2 ? marwah : safa)
    tahallul()
    expect(tutup).toEqual(['hijir', 'mulaiMarwah']); expect(g().run.mistakes).toEqual({ hijir: 1, mulaiMarwah: 1 })
  })

  test('Mode Latihan: menyatakan selesai terlalu cepat dan mulai di tempat yang salah selalu dijelaskan', async () => {
    await miqatSampaiMataf('latihan'); at = K(9, 0); langkah(at); expect(g().phase).toBe('toStart')
    g().startHere(); expect(g().mistake).toBe('mulaiTawaf'); g().set({ mistake: null })
    keHajar(); g().startHere(); expect(g().phase).toBe('tawaf'); baru()
    for (let i = 0; i < 5; i++) luar()
    tembusHijir(); expect(g().tawaf.laps).toBe(5)
    g().finishHere(); expect([g().mistake, g().phase]).toEqual(['kurangTawaf', 'tawaf']); g().set({ mistake: null })
    luar(); luar(); expect([g().tawaf.laps, g().screen]).toEqual([7, 'playing'])
    g().finishHere(); expect(g().screen).toBe('tawafDone'); g().continueAfterTawaf(); maqamZamzam()
    langkah(marwah); g().startHere(); expect([g().mistake, g().phase]).toEqual(['mulaiMarwah', 'toSafa']); g().set({ mistake: null })
    langkah(safa); g().startHere(); expect(g().phase).toBe('sai'); baru(); at = safa
    for (let i = 1; i <= 5; i++) jalan(i % 2 ? marwah : safa)
    g().finishHere(); expect([g().mistake, g().sai.trips]).toEqual(['kurangSai', 5]); g().set({ mistake: null })
    jalan(safa); jalan(marwah); g().finishHere()
    tahallul()
    expect(g().run.mistakes).toEqual({ mulaiTawaf: 1, hijir: 1, kurangTawaf: 1, mulaiMarwah: 1, kurangSai: 1 })
  })

  test('arah terbalik dan berbalik di tengah sa\'i dijelaskan tanpa menambah hitungan', async () => {
    await miqatSampaiMataf('belajar'); keHajar()
    jalan(K(0, 9), K(-9, 9), K(-9, 0)); expect(tutup).toEqual(['arah']); expect(g().tawaf.laps).toBe(0)
    g().set({ phase: 'sai', sai: newSai() }); baru(); at = safa; langkah(safa)
    jalan([(safa[0] * 3 + marwah[0]) / 4, (safa[1] * 3 + marwah[1]) / 4], safa)
    expect(tutup).toContain('balikSai'); expect(g().sai.trips).toBe(0)
  })
})

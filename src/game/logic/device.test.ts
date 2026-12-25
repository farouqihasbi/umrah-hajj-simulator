import { describe, expect, test } from 'bun:test'
import { SMALL, deviceTier, frameDue, isThrifty, startQuality, texScale, tooSmall, type DeviceFacts } from './device'

const F: DeviceFacts = { webgl2: true, phone: true, memory: 4, cores: 8 }
describe('pemeriksaan perangkat', () => {
  test('tanpa WebGL 2 tidak bisa dimainkan, di HP maupun komputer', () => {
    expect(deviceTier({ ...F, webgl2: false })).toBe('tidak')
    expect(deviceTier({ webgl2: false, phone: false })).toBe('tidak')
  })
  test('HP dengan RAM 2 GB atau empat inti mulai dari Sangat ringan', () => {
    for (const f of [{ ...F, memory: 2 }, { ...F, memory: 1 }, { ...F, cores: 4 }]) { expect(deviceTier(f)).toBe('pas'); expect(startQuality(f)).toBe('lite') }
  })
  test('HP biasa mulai dari Rendah; komputer dari Sedang', () => {
    expect(deviceTier(F)).toBe('cukup'); expect(startQuality(F)).toBe('low')
    expect(startQuality({ webgl2: true, phone: false, memory: 8, cores: 4 })).toBe('medium')
  })
  test('iPhone dan Firefox tidak memberi tahu RAM: tidak dianggap pas-pasan', () => {
    expect(deviceTier({ webgl2: true, phone: true, cores: 6 })).toBe('cukup')
    expect(deviceTier({ webgl2: true, phone: true })).toBe('cukup')
  })
})
describe('penghematan gambar di HP', () => {
  test('gambar besar jadi setengah di Rendah dan Sangat ringan, tetap penuh di Sedang dan Tinggi', () => {
    for (const q of ['low', 'lite'] as const) { expect(isThrifty(q)).toBe(true); expect(texScale(q, 1024, 1024)).toBe(0.5); expect(texScale(q, 768, 200)).toBe(0.5) }
    for (const q of ['medium', 'high'] as const) { expect(isThrifty(q)).toBe(false); expect(texScale(q, 1024, 1024)).toBe(1) }
  })
  test('gambar yang sudah kecil tidak dikecilkan lagi', () => { expect(texScale('lite', 256, 256)).toBe(1); expect(texScale('lite', 16, 512)).toBe(1) })
  test('makin rendah kualitas, makin banyak benda kecil yang dilewati', () => {
    expect(SMALL.lite).toBeGreaterThan(SMALL.low); expect(SMALL.low).toBeGreaterThan(SMALL.medium); expect(SMALL.medium).toBeGreaterThan(SMALL.high)
    // papan 4 m (jari-jari 2 m) masih digambar pada jarak 150 m di semua tingkat
    for (const q of ['lite', 'low', 'medium', 'high'] as const) expect(tooSmall(2, 150, q, true)).toBe(false)
  })
  test('di batas jarak benda tidak berkedip', () => {
    const d = 1 / SMALL.low
    expect(tooSmall(1, d * 1.05, 'low', true)).toBe(false) // yang sudah tampak tetap tampak
    expect(tooSmall(1, d * 1.05, 'low', false)).toBe(true) // yang belum tampak belum muncul
  })
})
describe('batas 30 gambar per detik', () => {
  const run = (hz: number) => { let last = 0, n = 0; for (let i = 1; i <= hz * 10; i++) { const t = (i * 1000) / hz; if (frameDue(t, last)) { last = t; n++ } } return n / 10 }
  test('layar 30, 60, 90 dan 120 Hz jatuh di 30; 144 Hz di sekitar 29', () => {
    for (const hz of [30, 60, 90, 120]) expect(run(hz)).toBeCloseTo(30, 0)
    expect(run(144)).toBeGreaterThan(28)
  })
})

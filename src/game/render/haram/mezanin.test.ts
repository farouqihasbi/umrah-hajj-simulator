import { describe, expect, test } from 'bun:test'
import type * as THREE from 'three'
import { FAHD_ESC, FAHD_STAIR, MEZ, MEZ_Y, inMezanin, mezWall, mezanin, toFahd } from '../../config/fahd'
import { HH, type Pt } from '../../config/haram'
import { ESC } from '../../config/haramEscalators'
import { FAHD_RISES } from '../../config/haramStairs'
import { KAKI_15, MEZ15 } from '../../config/pintuMasaa'
import { MASAA } from '../../config/world'
import { MZ, PAPAN_MEZ, kotakLangit, mezaninFahd, mezaninMasaa, mukaDinding, pintuMez, tepiMez } from './mezaninGeo'

const titik = (g: THREE.BufferGeometry): [number, number, number][] => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]) }
/** titik-titik di sepanjang sisi dan di tengah tiap segitiga, supaya bidang besar yang melintang ikut tertangkap */
const contoh = (g: THREE.BufferGeometry) => { const t = titik(g), out: [number, number, number][] = []; for (let i = 0; i < t.length; i += 3) for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) { const c = 6 - a - b; out.push([0, 1, 2].map((k) => (t[i][k] * a + t[i + 1][k] * b + t[i + 2][k] * c) / 6) as [number, number, number]) } return out }
const sisi = [1, -1] as const

describe('pelapis mezanin Gerbang Raja Fahd', () => {
  const semua = sisi.flatMap((s) => FAHD_RISES.map((r) => ({ s, ...r, g: mezaninFahd(s, r.h0, r.mid) })))
  test('ringan, di dalam dinding, dan tidak menembus plafon', () => {
    for (const { s, h0, g } of semua) {
      expect(g.badan.attributes.position.count / 3).toBeLessThan(1600)
      for (const [x, y, z] of titik(g.badan)) { const [a, b] = toFahd(x, z); expect(y).toBeGreaterThanOrEqual(h0); expect(y).toBeLessThan(h0 ? 21 : HH.ceil); expect(b).toBeGreaterThan(mezWall(s, Math.abs(a)) - 1) }
    }
  })
  test('pintu 78 dan 80 tetap terbuka selebar jalannya, dan pelapisnya menutup muka dinding, bukan menembusnya', () => {
    for (const s of sisi) {
      const { c, t, n } = pintuMez(s), bersih = MZ.pintu - 0.02
      for (const [x, y, z] of contoh(mezaninFahd(s, 0, MEZ_Y).badan)) { const [a, b] = toFahd(x, z), d: Pt = [Math.abs(a) - c[0], b - c[1]], maju = d[0] * n[0] + d[1] * n[1]; if (Math.abs(d[0] * t[0] + d[1] * t[1]) < bersih && maju > -1.5 && maju < 1.5) expect(y < MEZ_Y + 0.02 || y > MEZ_Y + MZ.h - 0.3).toBe(true) }
      expect(MZ.pintu).toBeLessThan(ESC.door); expect(MZ.kulit).toBeGreaterThan(0.6)
      const [p, q, r] = mukaDinding(s); for (const [u, b] of [p, q, r]) { const k = b - mezWall(s, u); expect(k).toBeGreaterThan(0.6); expect(k).toBeLessThan(1) }
    }
  })
  test('mulut tangga dan eskalator bebas, dan orang lewat di bawah balok tepinya', () => {
    for (const { s, mid, g } of semua) {
      for (const [x, y, z] of contoh(g.badan)) {
        const [a, b] = toFahd(x, z), u = Math.abs(a); if (y < mid + 0.05 || y > mid + 2.2) continue
        // di selatan tangganya merapat ke dinding: yang setebal dindingnya sendiri tidak dihitung
        if (b < mezWall(s, u) + 0.85) continue
        for (const c of [FAHD_STAIR.b1, FAHD_STAIR.b2]) expect(Math.abs(u - MEZ.u0) < 1 && Math.abs(b - c) < FAHD_STAIR.width / 2 - 0.3).toBe(false)
        for (const c of FAHD_ESC.b[s]) expect(Math.abs(u - MEZ.u1) < 1 && Math.abs(b - c) < FAHD_ESC.half + FAHD_ESC.lane / 2).toBe(false)
      }
      for (const r of tepiMez(s)) for (const [e, c, w] of [[MEZ.u0, FAHD_STAIR.b1, 1.6], [MEZ.u0, FAHD_STAIR.b2, 1.6], [MEZ.u1, FAHD_ESC.b[s][0], 1.45], [MEZ.u1, FAHD_ESC.b[s][1], 1.45]]) if (r.u === e) expect(r.b1 <= c - w + 1e-9 || r.b0 >= c + w - 1e-9).toBe(true)
    }
    expect(MEZ_Y - MZ.balok).toBeGreaterThan(2.6)
  })
  test('badan tiang berdiri di tempat tabrakannya, dan kotak langit-langitnya utuh di bawah pelat', () => {
    for (const s of sisi) {
      const tiang = mezanin(s).posts, g = mezaninFahd(s, 0, MEZ_Y), dekat = (x: number, z: number) => Math.min(...tiang.map((p) => Math.hypot(p[0] - x, p[1] - z)))
      // setinggi dada tidak ada apa pun selain dinding dan tiang; jari-jari tiangnya sebesar tabrakannya
      for (const [x, y, z] of contoh(g.badan)) { if (y < 1 || y > 2.5) continue; const [a, b] = toFahd(x, z); if (b < mezWall(s, Math.abs(a)) + 1) continue; expect(dekat(x, z)).toBeLessThan(MZ.tiang / Math.cos(Math.PI / 8) + 0.02) }
      expect(kotakLangit(s).length).toBeGreaterThan(7)
      for (const k of kotakLangit(s)) for (const i of [-1, 1]) for (const j of [-1, 1]) { const u = k.u + i * k.hu; expect(u > MEZ.u0 && u < MEZ.u1 && k.b + j * k.hb < MEZ.back[s] && k.b + j * k.hb > mezWall(s, u) + 0.6).toBe(true); expect(k.hb / k.hu).toBeGreaterThan(0.7); expect(k.hb / k.hu).toBeLessThan(1.4) }
      for (const [x, , z] of titik(g.lampu)) expect(inMezanin(x, z)).toBe(true)
    }
  })
})
test("pelapis mezanin Pintu 15 Mas'a: pintunya terbuka, jalan di bawahnya bebas, dan tidak keluar dari dinding timur", () => {
  const g = mezaninMasaa(); expect(g.badan.attributes.position.count / 3).toBeLessThan(700)
  for (const [x, y, z] of contoh(g.badan)) {
    expect(x).toBeLessThanOrEqual(MASAA.x1 + 1e-6); expect(x).toBeLessThan(KAKI_15)
    if (y > MEZ15.y + 0.02 && y < MEZ15.y + MEZ15.h) expect(Math.abs(z - MEZ15.z)).toBeGreaterThan(MEZ15.half)
    if (y < 3.8) expect(x).toBeGreaterThan(MASAA.x1 - 0.2)
  }
})
test('papan nomor pintu di sisi dalam utuh: di bawah plafon, di atas lubang pintu, dan tidak tertutup pita ambangnya', () => {
  const s = PAPAN_MEZ.t / 2; expect(MEZ_Y + PAPAN_MEZ.fahd + s).toBeLessThan(HH.ceil - 0.05); expect(PAPAN_MEZ.fahd - s).toBeGreaterThan(MZ.h - 0.24)
  // pita ambang Pintu 15: 0,24 sampai 0,6 m di atas lubangnya
  expect(PAPAN_MEZ.masaa - s).toBeGreaterThan(MEZ15.h + 0.6)
})

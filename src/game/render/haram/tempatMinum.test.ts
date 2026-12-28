import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { inPoly, distPoly, MAIN_OUTER, toFahd } from '../../config/haram'
import { AT_MINUM, BERDIRI_MINUM, DEPAN_MINUM, LEBAR_MINUM, MINUM, POS_MINUM, diTempatMinum, duniaMinum, keranMinum } from '../../config/tempatMinum'
import { findPath } from '../../logic/navgraph'
import { facilityNear } from '../../data/haramFacilities'
import { HARAM_NAV } from '../../data/haramNav'
import { blockedAt } from '../../data/haramObstacles'
import { BINTANG, SUMBU_MOTIF, garisBintang, tempatMinum } from './tempatMinumGeo'

describe('tempat minum pelataran barat', () => {
  test('di luar bangunan, di antara sumbu gerbang dan tangga basemen; keran menghadap ke luar', () => {
    expect(inPoly(...POS_MINUM, MAIN_OUTER)).toBe(false); expect(distPoly(...POS_MINUM, MAIN_OUTER)).toBeGreaterThan(10)
    const [u, b] = toFahd(...POS_MINUM); expect(u).toBeCloseTo(AT_MINUM.u, 3); expect(b).toBeCloseTo(AT_MINUM.b, 3)
    expect(toFahd(...duniaMinum(0, 1))[1]).toBeCloseTo(AT_MINUM.b - 1, 3); expect(toFahd(...duniaMinum(1, 0))[0]).toBeCloseTo(AT_MINUM.u + 1, 3)
  })
  test('tidak menutup satu pun jalur lantai dasar: jaraknya lebih dari 0,9 m', () => {
    const m = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])), kena: string[] = []
    for (const e of HARAM_NAV.edges) {
      const a = m.get(e.a)!, b = m.get(e.b)!
      if (a.floor !== 0 || b.floor !== 0) continue
      const L = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1]), k = Math.ceil(L / 0.3)
      for (let i = 0; i <= k; i++) if (diTempatMinum(a.pos[0] + ((b.pos[0] - a.pos[0]) * i) / k, a.pos[1] + ((b.pos[1] - a.pos[1]) * i) / k, a.id === 'f_zamzam_fahd' || b.id === 'f_zamzam_fahd' ? 0.5 : 0.9)) { kena.push(`${e.a}-${e.b}`); break }
    }
    expect(kena).toEqual([])
  })
  test('bisa dicapai dan dipakai: ada di rute, tempat berdirinya bebas dan dikenali; temboknya padat', () => {
    expect(findPath(HARAM_NAV, 'g_fahd', 'f_zamzam_fahd')).toBeTruthy()
    expect(blockedAt(BERDIRI_MINUM[0], 0, BERDIRI_MINUM[1])).toBeNull(); expect(facilityNear(...BERDIRI_MINUM)?.id).toBe('zamzam_fahd')
    expect(blockedAt(POS_MINUM[0], 0, POS_MINUM[1])).toBe('tempat minum pelataran')
  })
  test('motif: satu bintang per pelat, pitanya bersambung, dan seluruhnya di muka tembok', () => {
    const g = garisBintang(MINUM.n, MINUM.petak)
    expect(g).toHaveLength(MINUM.n + 2)
    // sisi miring 45 derajat, seperti persegi yang diputar
    for (const l of g.slice(MINUM.n)) { expect(l[0][0]).toBe(0); expect(l[l.length - 1][0]).toBeCloseTo(LEBAR_MINUM, 6); for (let i = 1; i < l.length; i++) { const dx = l[i][0] - l[i - 1][0], dy = Math.abs(l[i][1] - l[i - 1][1]); expect(dx).toBeGreaterThan(0); expect(dy < 1e-9 || Math.abs(dx - dy) < 1e-9).toBe(true) } }
    expect(SUMBU_MOTIF + BINTANG.r).toBeLessThan(MINUM.h - 0.05); expect(SUMBU_MOTIF - BINTANG.r).toBeGreaterThan(MINUM.pijak.h + 0.05)
  })
  test('geometri: ukuran sesuai tapak, garis menghadap ke luar di kedua sisi, keran hanya di bagian bersandaran, ringan', () => {
    const g = tempatMinum(), b = new THREE.Box3().setFromBufferAttribute(g.batu.getAttribute('position') as THREE.BufferAttribute)
    expect(b.max.x - b.min.x).toBeCloseTo(LEBAR_MINUM, 4); expect(b.max.y).toBeCloseTo(MINUM.sandaran, 4); expect(b.max.z).toBeCloseTo(DEPAN_MINUM, 4)
    const p = g.garis.getAttribute('position'), q = g.garis.getAttribute('normal')
    for (let i = 0; i < p.count; i++) expect(Math.sign(q.getZ(i))).toBe(Math.sign(p.getZ(i)))
    expect(keranMinum().length).toBeGreaterThanOrEqual(10); expect(Math.min(...keranMinum())).toBeGreaterThan(-LEBAR_MINUM / 2 + MINUM.tanpaKeran * MINUM.petak)
    expect(Object.values(g).reduce((t, x) => t + x.getAttribute('position').count / 3, 0)).toBeLessThan(2500)
  })
})

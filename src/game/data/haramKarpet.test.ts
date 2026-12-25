import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { hallCells } from '../config/haram'
import { PRAYER_SECTORS, SAF_GAP } from '../config/haramPrayer'
import { KARPET, WARNA_KARPET, carpetRows, carpets, onCarpet } from './haramKarpet'
import { PRAY_CAPACITY, SEAM, praySlots } from './haramPrayer'

const COLS = hallCells().map((c) => c.p), list = carpets()
test('tiap saf pria dan wanita punya deret karpetnya sendiri; saf kosong di antaranya tidak berkarpet', () => {
  for (const s of PRAYER_SECTORS) {
    const rows = carpetRows(s)
    expect(rows.length).toBeLessThan(s.rows)
    for (const r of rows) expect(list.filter((c) => c.zone === s.id && c.row === r).reduce((n, c) => n + c.len, 0), `${s.id} saf ${r}`).toBeGreaterThan(s.half * 2 * 0.55)
    expect(list.filter((c) => c.zone === s.id).every((c) => rows.includes(c.row))).toBe(true)
  }
  // lantai terlihat di antara dua saf
  expect(SAF_GAP - KARPET.w).toBeCloseTo(0.2, 5)
})
test('lembar tidak tertindih alas tiang, tidak saling menindih, dan sisi panjangnya tegak lurus arah Ka\'bah', () => {
  for (const c of list) {
    const ux = Math.cos(c.ry!), uz = -Math.sin(c.ry!)
    expect(Math.abs(ux * c.p[0] + uz * c.p[2])).toBeLessThan(1e-6)
// jarak sumbu tiang ke tepi lembar, dihitung di kerangka lembarnya: alas tiang berjari-jari 0,75
    for (const [a, b] of COLS) {
      const dx = a - c.p[0], dz = b - c.p[2], u = Math.max(0, Math.abs(dx * ux + dz * uz) - c.len / 2), v = Math.max(0, Math.abs(dz * ux - dx * uz) - KARPET.w / 2)
      expect(Math.hypot(u, v)).toBeGreaterThan(0.8)
    }
    for (const d of list) if (d !== c && d.zone === c.zone && d.row === c.row) expect(Math.hypot(d.p[0] - c.p[0], d.p[2] - c.p[2])).toBeGreaterThan((c.len + d.len) / 2)
  }
})
test('semua tempat salat jamaah: tumit, dahi saat sujud dan kedua bahu berada di atas karpet', () => {
  for (const q of praySlots(PRAY_CAPACITY)) {
    const fx = Math.sin(q.ry), fz = Math.cos(q.ry)
    for (const ahead of [-0.1, 0.45, 0.97]) for (const side of [-0.25, -0.12, 0, 0.12, 0.25]) expect(onCarpet(q.pos[0] + fx * ahead + fz * side, q.pos[1] + fz * ahead - fx * side, SEAM + 0.005)).toBe(true)
  }
})
test('model karpet: satu gambar, ukuran lembar sesuai data, dan warnanya sama dengan pilihan di data', () => {
  const buf = readFileSync(join(import.meta.dir, '../../../public/assets/buildings/perlengkapan_haram.glb')), g = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
  const mat = g.materials.findIndex((m: { name: string }) => m.name === 'karpet')
  expect(g.materials[mat].extras.warna).toBe(WARNA_KARPET); expect(g.images.filter((i: { name: string }) => i.name.startsWith('karpet')).length).toBe(1)
  for (const [n, len] of [['pl_karpet4', KARPET.long], ['pl_karpet3', KARPET.short]] as const) {
    const p = g.meshes[g.nodes.find((q: { name: string }) => q.name === n).mesh].primitives[0], a = g.accessors[p.attributes.POSITION]
    expect(p.material).toBe(mat); expect(a.max[0] - a.min[0]).toBeCloseTo(len, 4); expect(a.max[2] - a.min[2]).toBeCloseTo(KARPET.w, 4); expect(a.max[1]).toBeCloseTo(KARPET.h, 4)
  }
})

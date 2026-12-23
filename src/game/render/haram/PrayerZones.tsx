'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { MEN_ROWS, PRAYER_SECTORS, SAF_GAP, SLOT_GAP, WOMEN_FROM, sectorAngle, sectorHalf, type PrayerSector } from '../../config/haramPrayer'

const CARPET = '#1f5f4b', LINE = '#e9dfbd'
/** tambahkan pita busur datar (jari-jari rIn..rOut) di ketinggian y ke daftar titik */
function arc(pos: number[], idx: number[], s: PrayerSector, rIn: number, rOut: number, y: number, uv?: number[]) {
  const a = sectorAngle(s), h = sectorHalf(s), n = Math.max(4, Math.ceil((2 * h * rOut) / 2.5)), base = pos.length / 3
  for (let k = 0; k <= n; k++) {
    const t = a - h + (2 * h * k) / n, c = Math.cos(t), sn = -Math.sin(t)
    pos.push(c * rIn, y, sn * rIn, c * rOut, y, sn * rOut)
    // satu petak tekstur = dua tempat salat dan satu saf; tepi bergaris petak berada di sisi Ka'bah, dan relungnya jatuh di tiap tempat
    if (uv) { const u = ((t - a) * s.r0) / (2 * SLOT_GAP) + 0.25; uv.push(u, 0, u, (rOut - rIn) / SAF_GAP) }
    if (k < n) { const i = base + k * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2) }
  }
}
function flat(build: (pos: number[], idx: number[], uv: number[]) => void) {
  const pos: number[] = [], idx: number[] = [], uv: number[] = []
  build(pos, idx, uv)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  if (uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setIndex(idx)
  return g
}

/**
 * Penanda zona shalat di lantai dasar (config/haramPrayer.ts): karpet hijau untuk saf pria dan saf wanita, dan garis saf yang
 * melengkung menghadap Ka'bah. Dua draw call untuk semua zona, tanpa tabrakan. Letak dan warnanya penempatan simulasi.
 * Dengan `woven` (bahan karpet bertekstur dari interior_haram.glb) karpet digambar bermotif dan garis safnya sudah ada di teksturnya.
 */
export function HaramPrayerZones({ woven }: { woven?: THREE.Material }) {
  const { carpet, lines } = useMemo(() => {
    const blocks = (s: PrayerSector): [number, number][] => [[0, MEN_ROWS], [WOMEN_FROM, s.rows]]
    return {
      carpet: flat((p, i, uv) => { for (const s of PRAYER_SECTORS) for (const [a, b] of blocks(s)) arc(p, i, s, s.r0 + (a - 0.5) * SAF_GAP, s.r0 + (b - 0.5) * SAF_GAP, 0.03, uv) }),
      lines: flat((p, i) => { for (const s of PRAYER_SECTORS) for (const [a, b] of blocks(s)) for (let r = a; r < b; r++) arc(p, i, s, s.r0 + r * SAF_GAP - 0.5, s.r0 + r * SAF_GAP - 0.42, 0.045) }),
    }
  }, [])
  if (woven) return <mesh geometry={carpet} material={woven} receiveShadow />
  return (
    <>
      <mesh geometry={carpet} receiveShadow><meshStandardMaterial color={CARPET} roughness={0.95} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={lines}><meshStandardMaterial color={LINE} roughness={0.9} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} userData={{ noBrick: true }} /></mesh>
    </>
  )
}
